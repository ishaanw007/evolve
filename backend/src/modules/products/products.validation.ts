import { z } from "zod"

const booleanQuery = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .optional()
  .transform((v) => v === true || v === "true")

export const createProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  casNumber: z.string().optional(),
  brandId: z.string({ required_error: "brandId is required" }).uuid("brandId must be a valid id"),
  categoryId: z
    .string({ required_error: "categoryId is required" })
    .uuid("categoryId must be a valid id"),
  price: z.number().min(0, "Price must be positive"),
  stock: z.number().int().min(0).default(0),
  unit: z.string().default("unit"),
  imageUrl: z.string().url().optional(),
})

// On update everything is optional; brandId/categoryId are still validated if sent.
export const updateProductSchema = createProductSchema
  .partial()
  .extend({ isActive: z.boolean().optional() })

export const queryProductsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  brandId: z.string().uuid().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  sort: z.enum(["name", "price", "createdAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  includeInactive: booleanQuery,
})

export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
export type QueryProductsInput = z.infer<typeof queryProductsSchema>
