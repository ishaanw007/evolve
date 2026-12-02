import { z } from "zod"

export const queryUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  role: z.enum(["user", "admin"]).optional(),
})

export type QueryUsersInput = z.infer<typeof queryUsersSchema>
