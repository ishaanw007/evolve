import { z } from "zod"

export const createQuotationSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1, "At least one item is required"),
  notes: z.string().max(1000).optional(),
})

export const priceQuotationSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        unitPrice: z.number().min(0, "Price must be 0 or greater"),
      }),
    )
    .min(1, "At least one item price is required"),
  notes: z.string().max(2000).optional(),
})

export const updateQuotationStatusSchema = z.object({
  status: z.enum(["requested", "quoted", "converted", "cancelled"]),
})

export type CreateQuotationInput = z.infer<typeof createQuotationSchema>
export type PriceQuotationInput = z.infer<typeof priceQuotationSchema>
export type UpdateQuotationStatusInput = z.infer<typeof updateQuotationStatusSchema>
