import { prisma } from "../../config/db.js"
import type { CreateEnquiryInput, QueryEnquiriesInput } from "./enquiries.validation.js"

function emptyToNull(value: string | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export async function create(input: CreateEnquiryInput) {
  return prisma.contactEnquiry.create({
    data: {
      name: input.name,
      company: input.company,
      email: input.email.toLowerCase(),
      phone: input.phone,
      product: input.product,
      quantity: emptyToNull(input.quantity),
      message: emptyToNull(input.message),
    },
    select: {
      id: true,
      createdAt: true,
    },
  })
}

export async function list(query: QueryEnquiriesInput) {
  const { page, limit, search } = query
  const skip = (page - 1) * limit

  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { company: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
          { phone: { contains: search, mode: "insensitive" as const } },
          { product: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {}

  const [enquiries, total] = await Promise.all([
    prisma.contactEnquiry.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.contactEnquiry.count({ where }),
  ])

  return {
    enquiries,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  }
}
