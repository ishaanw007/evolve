import { prisma } from "../../config/db.js"
import { AppError } from "../../middleware/index.js"
import { sendBillEmail } from "../../lib/mailer.js"

const billInclude = {
  user: { select: { id: true, email: true, name: true } },
  order: {
    include: {
      quotation: { select: { id: true, quoteNumber: true } },
      items: {
        include: {
          product: {
            include: { brand: true, category: true },
          },
        },
      },
    },
  },
}

export async function listAll() {
  return prisma.bill.findMany({
    include: billInclude,
    orderBy: { createdAt: "desc" },
  })
}

export async function listMine(userId: string) {
  return prisma.bill.findMany({
    where: { userId },
    include: billInclude,
    orderBy: { createdAt: "desc" },
  })
}

export async function getById(id: string, userId?: string, isAdmin = false) {
  const bill = await prisma.bill.findUnique({
    where: { id },
    include: billInclude,
  })

  if (!bill) {
    throw new AppError(404, "Bill not found")
  }

  if (!isAdmin && userId && bill.userId !== userId) {
    throw new AppError(403, "Access denied")
  }

  return bill
}

export async function resendEmail(id: string) {
  const bill = await prisma.bill.findUnique({
    where: { id },
    include: billInclude,
  })

  if (!bill) {
    throw new AppError(404, "Bill not found")
  }

  const billing = bill.billingDetails as { name?: string } | null
  const mail = await sendBillEmail({
    to: bill.email,
    customerName: billing?.name || bill.user.name,
    billNumber: bill.billNumber,
    orderNumber: bill.order.orderNumber || bill.order.id.slice(0, 8),
    quoteNumber: bill.order.quotation?.quoteNumber ?? null,
    items: bill.order.items.map((i) => ({
      name: i.product.name,
      catalogNumber: i.product.catalogNumber,
      hsnCode: i.hsnCode,
      quantity: i.quantity,
      unitPrice: Number(i.price),
      gstRate: bill.gstRate,
    })),
    taxableAmount: Number(bill.taxableAmount) || Number(bill.amount),
    cgstAmount: Number(bill.cgstAmount),
    sgstAmount: Number(bill.sgstAmount),
    igstAmount: Number(bill.igstAmount),
    gstRate: bill.gstRate,
    total: Number(bill.amount),
    billingDetails: bill.billingDetails as Record<string, string> | null,
    placeOfSupply: bill.placeOfSupply,
  })

  const updated = await prisma.bill.update({
    where: { id },
    data: { sentAt: new Date() },
    include: billInclude,
  })

  return { bill: updated, emailSent: mail.sent, emailNote: mail.note }
}
