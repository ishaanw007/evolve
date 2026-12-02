import { prisma } from "../../config/db.js"
import { AppError } from "../../middleware/index.js"
import {
  slugify,
  type CreateCategoryInput,
  type QueryCategoriesInput,
  type UpdateCategoryInput,
} from "./categories.validation.js"

const withCount = { _count: { select: { products: true } } } as const

export async function list(query: QueryCategoriesInput) {
  const { page, limit, search, includeInactive } = query
  const skip = (page - 1) * limit

  const where = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { slug: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  }

  const [categories, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: "asc" },
      include: withCount,
    }),
    prisma.category.count({ where }),
  ])

  return {
    categories,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

export async function getById(id: string) {
  const category = await prisma.category.findUnique({ where: { id }, include: withCount })
  if (!category) throw new AppError(404, "Category not found")
  return category
}

export async function create(input: CreateCategoryInput) {
  const slug = input.slug?.trim() || slugify(input.name)

  const existing = await prisma.category.findFirst({
    where: { OR: [{ name: input.name }, { slug }] },
  })
  if (existing) throw new AppError(409, "A category with this name or slug already exists")

  return prisma.category.create({
    data: { ...input, slug },
    include: withCount,
  })
}

export async function update(id: string, input: UpdateCategoryInput) {
  const current = await getById(id)

  const nextName = input.name ?? current.name
  const nextSlug = input.slug?.trim() || (input.name ? slugify(input.name) : current.slug)

  if (nextName !== current.name || nextSlug !== current.slug) {
    const clash = await prisma.category.findFirst({
      where: { id: { not: id }, OR: [{ name: nextName }, { slug: nextSlug }] },
    })
    if (clash) throw new AppError(409, "A category with this name or slug already exists")
  }

  const renamed = nextName !== current.name

  // Keep the legacy products.category text column in sync on rename.
  const [category] = await prisma.$transaction([
    prisma.category.update({
      where: { id },
      data: { ...input, slug: nextSlug },
      include: withCount,
    }),
    ...(renamed
      ? [
          prisma.product.updateMany({
            where: { categoryId: id },
            data: { categoryName: nextName },
          }),
        ]
      : []),
  ])

  return category
}

/** Soft delete: products keep their categoryId, the category is just hidden. */
export async function remove(id: string) {
  await getById(id)
  return prisma.category.update({
    where: { id },
    data: { isActive: false },
    include: withCount,
  })
}
