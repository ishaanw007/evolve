import { z } from "zod"

const trimmed = (min: number, max: number) =>
  z.string().trim().min(min).max(max)

export const createEnquirySchema = z.object({
  name: trimmed(2, 120),
  company: trimmed(2, 160),
  email: z.string().trim().email().max(160),
  phone: trimmed(7, 30),
  product: trimmed(2, 300),
  quantity: z.string().trim().max(80).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
})

export const queryEnquiriesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(120).optional(),
})

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>
export type QueryEnquiriesInput = z.infer<typeof queryEnquiriesSchema>
