import { prisma } from "../../config/db.js"
import { AppError } from "../../middleware/index.js"
import {
  indexProduct,
  updateProduct as syncUpdateProduct,
  removeProduct as syncRemoveProduct,
} from "../search/sync.service.js"
import type {
  CreateProductInput,
  UpdateProductInput,
  QueryProductsInput,
} from "./products.validation.js"

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

async function assertBrand(brandId: string) {
  const brand = await prisma.brand.findUnique({ where: { id: brandId } })
  if (!brand) throw new AppError(400, "Brand not found")
  return brand
}

async function assertCategory(categoryId: string) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } })
  if (!category) throw new AppError(400, "Category not found")
  return category
}

export async function list(query: QueryProductsInput) {
  const {
    page,
    limit,
    search,
    category,
    brand,
    categoryId,
    brandId,
    minPrice,
    maxPrice,
    sort,
    order,
    includeInactive,
  } = query
  const skip = (page - 1) * limit

  const where = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { description: { contains: search, mode: "insensitive" as const } },
        { casNumber: { contains: search, mode: "insensitive" as const } },
      ],
    }),
    ...(categoryId && { categoryId }),
    ...(category && { category: { name: category } }),
    ...(brandId && { brandId }),
    ...(brand && { brand: { name: brand } }),
    ...((minPrice !== undefined || maxPrice !== undefined) && {
      price: {
        ...(minPrice !== undefined && { gte: minPrice }),
        ...(maxPrice !== undefined && { lte: maxPrice }),
      },
    }),
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sort]: order },
      include: { brand: true, category: true },
    }),
    prisma.product.count({ where }),
  ])

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function getBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { brand: true, category: true },
  })

  if (!product) {
    throw new AppError(404, "Product not found")
  }

  return product
}

export async function getById(id: string) {
  const product = await prisma.product.findUnique({ where: { id } })

  if (!product) {
    throw new AppError(404, "Product not found")
  }

  return product
}

export async function create(input: CreateProductInput) {
  const slug = slugify(input.name)

  const existing = await prisma.product.findUnique({ where: { slug } })
  if (existing) {
    throw new AppError(409, "A product with this name already exists")
  }

  await assertBrand(input.brandId)
  const category = await assertCategory(input.categoryId)

  const product = await prisma.product.create({
    data: {
      ...input,
      slug,
      // keep legacy text column in sync
      categoryName: category.name,
    },
    include: { brand: true, category: true },
  })

  indexProduct(product.id).catch(() => {})

  return product
}

export async function update(id: string, input: UpdateProductInput) {
  await getById(id)

  const data: Record<string, unknown> = { ...input }
  if (input.name) {
    data.slug = slugify(input.name)
  }
  if (input.brandId) {
    await assertBrand(input.brandId)
  }
  if (input.categoryId) {
    const category = await assertCategory(input.categoryId)
    data.categoryName = category.name
  }

  const product = await prisma.product.update({
    where: { id },
    data,
    include: { brand: true, category: true },
  })

  if (input.isActive === false) {
    syncRemoveProduct(id).catch(() => {})
  } else if (input.isActive === true) {
    indexProduct(product.id).catch(() => {})
  } else {
    syncUpdateProduct(product.id).catch(() => {})
  }

  return product
}

export async function remove(id: string) {
  await getById(id)

  const product = await prisma.product.update({
    where: { id },
    data: { isActive: false },
  })

  syncRemoveProduct(id).catch(() => {})

  return product
}
