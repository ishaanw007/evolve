import { prisma } from "../../config/db.js"
import type { QueryUsersInput } from "./users.validation.js"

export async function list(query: QueryUsersInput) {
  const { page, limit, search, role } = query
  const skip = (page - 1) * limit

  const where = {
    ...(role && { role }),
    ...(search && {
      OR: [
        { email: { contains: search, mode: "insensitive" as const } },
        { name: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      // never expose passwordHash
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { orders: true } },
      },
    }),
    prisma.user.count({ where }),
  ])

  return {
    users,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}
