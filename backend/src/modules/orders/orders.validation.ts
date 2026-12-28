import { z } from "zod"

const addressSchema = z.object({
  name: z.string().trim().min(1),
  gstin: z.string().trim().max(15).optional().or(z.literal("")),
  address: z.string().trim().min(1),
  city: z.string().trim().min(1),
  state: z.string().trim().min(1),
  pincode: z.string().trim().min(4).max(10),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().optional().or(z.literal("")),
})

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1, "At least one item is required"),
  shippingAddress: z.object({
    name: z.string().min(1),
    address: z.string().min(1),
    city: z.string().min(1),
    state: z.string().min(1),
    pincode: z.string().min(1),
    phone: z.string().min(10),
  }),
})

export const createOrderFromQuotationSchema = z.object({
  gstRate: z.union([z.literal(5), z.literal(18)]),
  placeOfSupply: z.string().trim().min(2).max(80),
  dueDate: z.string().trim().min(8),
  billingDetails: addressSchema,
  shippingDetails: addressSchema,
  items: z
    .array(
      z.object({
        quotationItemId: z.string().uuid(),
        hsnCode: z.string().trim().min(2).max(12),
      }),
    )
    .min(1),
})

export const updateOrderStatusSchema = z.object({
  status: z.enum(["confirmed", "shipped", "delivered", "cancelled"]),
})

// Quote requests only need the list of items. No shipping address, no stock deduction.
export const createQuoteSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1, "At least one item is required"),
})

export type CreateOrderInput = z.infer<typeof createOrderSchema>
export type CreateOrderFromQuotationInput = z.infer<typeof createOrderFromQuotationSchema>
export type CreateQuoteInput = z.infer<typeof createQuoteSchema>
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>
export type InvoiceAddress = z.infer<typeof addressSchema>
