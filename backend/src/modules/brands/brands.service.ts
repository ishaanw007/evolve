import { prisma } from "../../config/db.js"
import { AppError } from "../../middleware/index.js"
import {
  slugify,
  type CreateBrandInput,
  type QueryBrandsInput,
  type UpdateBrandInput,
} from "./brands.validation.js"

const withCount = { _count: { select: { products: true } } } as const

export async function list(query: QueryBrandsInput) {
  const { page, limit, search, includeInactive } = query
  const skip = (page - 1) * limit

  const where = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { slug: { contains: search, mode: "insensitive" as const } },
        { description: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  }

  const [brands, total] = await Promise.all([
    prisma.brand.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: "asc" },
      include: withCount,
    }),
    prisma.brand.count({ where }),
  ])

  return {
    brands,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

export async function getById(id: string) {
  const brand = await prisma.brand.findUnique({ where: { id }, include: withCount })
  if (!brand) throw new AppError(404, "Brand not found")
  return brand
}

export async function create(input: CreateBrandInput) {
  const slug = input.slug?.trim() || slugify(input.name)

  const existing = await prisma.brand.findFirst({
    where: { OR: [{ name: input.name }, { slug }] },
  })
  if (existing) throw new AppError(409, "A brand with this name or slug already exists")

  const { logoUrl, ...rest } = input
  return prisma.brand.create({
    data: { ...rest, slug, logoUrl: logoUrl || null },
    include: withCount,
  })
}

export async function update(id: string, input: UpdateBrandInput) {
  const current = await getById(id)

  const nextName = input.name ?? current.name
  const nextSlug = input.slug?.trim() || (input.name ? slugify(input.name) : current.slug)

  if (nextName !== current.name || nextSlug !== current.slug) {
    const clash = await prisma.brand.findFirst({
      where: { id: { not: id }, OR: [{ name: nextName }, { slug: nextSlug }] },
    })
    if (clash) throw new AppError(409, "A brand with this name or slug already exists")
  }

  const { logoUrl, ...rest } = input
  return prisma.brand.update({
    where: { id },
    data: {
      ...rest,
      slug: nextSlug,
      ...(logoUrl !== undefined && { logoUrl: logoUrl || null }),
    },
    include: withCount,
  })
}

/** Soft delete: products keep their brandId, the brand is just hidden. */
export async function remove(id: string) {
  await getById(id)
  return prisma.brand.update({
    where: { id },
    data: { isActive: false },
    include: withCount,
  })
}
