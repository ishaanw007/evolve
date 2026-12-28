import crypto from "crypto"
import { prisma } from "../../config/db.js"
import { AppError } from "../../middleware/index.js"
import { sendBillEmail } from "../../lib/mailer.js"
import { calculateGst } from "../../lib/gst.js"
import type {
  CreateOrderFromQuotationInput,
  CreateOrderInput,
  CreateQuoteInput,
  UpdateOrderStatusInput,
} from "./orders.validation.js"

function makeNumber(prefix: string): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase()
  return `${prefix}-${date}-${suffix}`
}

const orderInclude = {
  user: { select: { id: true, email: true, name: true } },
  quotation: { select: { id: true, quoteNumber: true, email: true } },
  bill: true,
  items: { include: { product: true } },
}

export async function createQuote(userId: string, input: CreateQuoteInput) {
  const productIds = input.items.map((i) => i.productId)
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
  })

  if (products.length !== productIds.length) {
    throw new AppError(400, "One or more products not found")
  }

  let total = 0
  const orderItems = input.items.map((item) => {
    const product = products.find((p) => p.id === item.productId)!
    total += Number(product.price) * item.quantity
    return {
      productId: item.productId,
      quantity: item.quantity,
      price: product.price,
    }
  })

  return prisma.order.create({
    data: {
      userId,
      status: "pending",
      total,
      items: { create: orderItems },
    },
    include: orderInclude,
  })
}

export async function create(userId: string, input: CreateOrderInput) {
  const productIds = input.items.map((i) => i.productId)
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
  })

  if (products.length !== productIds.length) {
    throw new AppError(400, "One or more products not found")
  }

  let total = 0
  const orderItems = input.items.map((item) => {
    const product = products.find((p) => p.id === item.productId)!

    if (product.stock < item.quantity) {
      throw new AppError(400, `Insufficient stock for ${product.name}`)
    }

    const lineTotal = Number(product.price) * item.quantity
    total += lineTotal

    return {
      productId: item.productId,
      quantity: item.quantity,
      price: product.price,
    }
  })

  const order = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber: makeNumber("ORD"),
        userId,
        total,
        shippingAddress: input.shippingAddress,
        items: { create: orderItems },
      },
      include: orderInclude,
    })

    for (const item of input.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      })
    }

    return order
  })

  return order
}

/**
 * Admin creates a manual order from an accepted quotation:
 * - copies all quotation products & manually quoted unit prices
 * - marks the quotation as `converted`
 * - automatically creates a Bill
 * - emails the Bill to the email address the quotation was sent to
 */
export async function createFromQuotation(
  quotationId: string,
  input: CreateOrderFromQuotationInput,
) {
  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: {
      user: { select: { id: true, email: true, name: true } },
      items: { include: { product: true } },
      order: true,
    },
  })

  if (!quotation) {
    throw new AppError(404, "Quotation not found")
  }

  if (quotation.order || quotation.status === "converted") {
    throw new AppError(409, "An order has already been created for this quotation")
  }

  if (quotation.status === "cancelled") {
    throw new AppError(400, "Cannot create an order from a cancelled quotation")
  }

  if (quotation.status !== "quoted" || quotation.items.some((i) => i.unitPrice == null)) {
    throw new AppError(400, "Enter and save prices for all quotation items before creating an order")
  }

  const hsnByItemId = new Map(input.items.map((item) => [item.quotationItemId, item.hsnCode]))
  if (quotation.items.some((item) => !hsnByItemId.get(item.id))) {
    throw new AppError(400, "Enter an HSN code for every item")
  }

  const dueDate = new Date(input.dueDate)
  if (Number.isNaN(dueDate.getTime())) {
    throw new AppError(400, "Enter a valid due date")
  }

  const orderNumber = makeNumber("ORD")
  const billNumber = makeNumber("INV")

  let taxableTotal = 0
  const orderItems = quotation.items.map((item) => {
    const unitPrice = Number(item.unitPrice)
    taxableTotal += unitPrice * item.quantity
    return {
      productId: item.productId,
      quantity: item.quantity,
      price: unitPrice,
      hsnCode: hsnByItemId.get(item.id)!,
    }
  })

  const gst = calculateGst(taxableTotal, input.gstRate, input.placeOfSupply)

  const { order, bill } = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: quotation.userId,
        quotationId: quotation.id,
        status: "confirmed",
        total: gst.amountPayable,
        shippingAddress: input.shippingDetails,
        items: { create: orderItems },
      },
      include: orderInclude,
    })

    const bill = await tx.bill.create({
      data: {
        billNumber,
        orderId: order.id,
        userId: quotation.userId,
        email: input.billingDetails.email || quotation.email,
        amount: gst.amountPayable,
        gstRate: gst.gstRate,
        taxableAmount: gst.taxableAmount,
        cgstAmount: gst.cgstAmount,
        sgstAmount: gst.sgstAmount,
        igstAmount: gst.igstAmount,
        placeOfSupply: input.placeOfSupply,
        dueDate,
        billingDetails: input.billingDetails,
        shippingDetails: input.shippingDetails,
        sentAt: new Date(),
      },
    })

    for (const item of quotation.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { hsnCode: hsnByItemId.get(item.id)! },
      })
    }

    await tx.quotation.update({
      where: { id: quotation.id },
      data: { status: "converted" },
    })

    return { order: { ...order, bill }, bill }
  })

  const mail = await sendBillEmail({
    to: bill.email,
    customerName: input.billingDetails.name || quotation.user.name,
    billNumber: bill.billNumber,
    orderNumber,
    quoteNumber: quotation.quoteNumber,
    items: quotation.items.map((i) => ({
      name: i.product.name,
      catalogNumber: i.product.catalogNumber,
      hsnCode: hsnByItemId.get(i.id),
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice ?? 0),
      gstRate: gst.gstRate,
    })),
    taxableAmount: gst.taxableAmount,
    cgstAmount: gst.cgstAmount,
    sgstAmount: gst.sgstAmount,
    igstAmount: gst.igstAmount,
    gstRate: gst.gstRate,
    total: gst.amountPayable,
    billingDetails: input.billingDetails,
    placeOfSupply: input.placeOfSupply,
  })

  return {
    order,
    bill,
    emailSent: mail.sent,
    emailNote: mail.note,
  }
}

export async function listByUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  })
}

export async function listAll() {
  return prisma.order.findMany({
    include: orderInclude,
    orderBy: { createdAt: "desc" },
  })
}

export async function getById(id: string, userId?: string, isAdmin = false) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: orderInclude,
  })

  if (!order) {
    throw new AppError(404, "Order not found")
  }

  if (!isAdmin && userId && order.userId !== userId) {
    throw new AppError(403, "Access denied")
  }

  return order
}

export async function updateStatus(id: string, input: UpdateOrderStatusInput) {
  const order = await prisma.order.findUnique({ where: { id } })

  if (!order) {
    throw new AppError(404, "Order not found")
  }

  return prisma.order.update({
    where: { id },
    data: { status: input.status },
    include: orderInclude,
  })
}
