import crypto from "crypto"
import { prisma } from "../../config/db.js"
import { AppError } from "../../middleware/index.js"
import { sendQuotationEmail } from "../../lib/mailer.js"
import type {
  CreateQuotationInput,
  PriceQuotationInput,
  UpdateQuotationStatusInput,
} from "./quotations.validation.js"

function makeQuoteNumber(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase()
  return `QT-${date}-${suffix}`
}

const quotationInclude = {
  user: { select: { id: true, email: true, name: true } },
  items: {
    include: {
      product: {
        include: { brand: true, category: true },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
  order: {
    include: { bill: true },
  },
}

export async function create(userId: string, userEmail: string, input: CreateQuotationInput) {
  const productIds = [...new Set(input.items.map((i) => i.productId))]
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
  })

  if (products.length !== productIds.length) {
    throw new AppError(400, "One or more products not found")
  }

  return prisma.quotation.create({
    data: {
      quoteNumber: makeQuoteNumber(),
      userId,
      email: userEmail,
      status: "requested",
      total: 0,
      notes: input.notes?.trim() || null,
      items: {
        create: input.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: null,
        })),
      },
    },
    include: quotationInclude,
  })
}

export async function listMine(userId: string) {
  return prisma.quotation.findMany({
    where: { userId },
    include: quotationInclude,
    orderBy: { createdAt: "desc" },
  })
}

export async function listAll(status?: string) {
  const where =
    status && ["requested", "quoted", "converted", "cancelled"].includes(status)
      ? { status: status as "requested" | "quoted" | "converted" | "cancelled" }
      : {}

  return prisma.quotation.findMany({
    where,
    include: quotationInclude,
    orderBy: { createdAt: "desc" },
  })
}

export async function getById(id: string, userId?: string, isAdmin = false) {
  const quotation = await prisma.quotation.findUnique({
    where: { id },
    include: quotationInclude,
  })

  if (!quotation) {
    throw new AppError(404, "Quotation not found")
  }

  if (!isAdmin && userId && quotation.userId !== userId) {
    throw new AppError(403, "Access denied")
  }

  return quotation
}

export async function setPrices(id: string, input: PriceQuotationInput) {
  const quotation = await prisma.quotation.findUnique({
    where: { id },
    include: quotationInclude,
  })

  if (!quotation) {
    throw new AppError(404, "Quotation not found")
  }

  if (quotation.status === "converted") {
    throw new AppError(400, "Cannot re-price a quotation that is already converted to an order")
  }

  const priceByItemId = new Map(input.items.map((i) => [i.id, i.unitPrice]))

  for (const item of quotation.items) {
    if (!priceByItemId.has(item.id)) {
      throw new AppError(400, `Missing unitPrice for item ${item.product.name}`)
    }
  }

  let total = 0
  for (const item of quotation.items) {
    const price = priceByItemId.get(item.id)!
    total += price * item.quantity
  }

  const updated = await prisma.$transaction(async (tx) => {
    for (const item of quotation.items) {
      await tx.quotationItem.update({
        where: { id: item.id },
        data: { unitPrice: priceByItemId.get(item.id)! },
      })
    }

    return tx.quotation.update({
      where: { id },
      data: {
        total,
        status: "quoted",
        notes: input.notes !== undefined ? input.notes.trim() || null : quotation.notes,
        sentAt: new Date(),
      },
      include: quotationInclude,
    })
  })

  const mail = await sendQuotationEmail({
    to: updated.email,
    customerName: updated.user.name,
    quoteNumber: updated.quoteNumber,
    items: updated.items.map((i) => ({
      name: i.product.name,
      catalogNumber: i.product.catalogNumber,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice ?? 0),
    })),
    total: Number(updated.total),
    notes: updated.notes,
  })

  return {
    quotation: updated,
    emailSent: mail.sent,
    emailNote: mail.note,
  }
}

export async function updateStatus(id: string, input: UpdateQuotationStatusInput) {
  const existing = await prisma.quotation.findUnique({ where: { id } })
  if (!existing) {
    throw new AppError(404, "Quotation not found")
  }

  return prisma.quotation.update({
    where: { id },
    data: { status: input.status },
    include: quotationInclude,
  })
}
