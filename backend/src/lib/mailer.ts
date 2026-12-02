import nodemailer, { type Transporter } from "nodemailer"
import { env } from "../config/env.js"

export type MailResult = {
  sent: boolean
  note?: string
}

function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)
}

let cachedTransporter: Transporter | null = null

function getTransporter(): Transporter | null {
  if (!isSmtpConfigured()) return null
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 587,
      secure: (env.SMTP_PORT ?? 587) === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  }
  return cachedTransporter
}

function formatInr(value: number | string): string {
  const amount = typeof value === "string" ? Number(value) : value
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

async function sendMail(to: string, subject: string, html: string, text: string): Promise<MailResult> {
  const transporter = getTransporter()
  const from = env.SMTP_FROM || env.SMTP_USER || "no-reply@evolvelifesciences.in"

  if (!transporter) {
    console.log(`\n📧 [DEV MAIL — SMTP not configured]\nTo: ${to}\nSubject: ${subject}\n${text}\n`)
    return {
      sent: false,
      note: "SMTP not configured in backend/.env; email logged to server console.",
    }
  }

  try {
    await transporter.sendMail({ from, to, subject, html, text })
    return { sent: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to send email"
    console.error("❌ Email send error:", msg)
    return { sent: false, note: msg }
  }
}

export type QuotationMailItem = {
  name: string
  catalogNumber?: string | null
  quantity: number
  unitPrice: number
}

export async function sendQuotationEmail(params: {
  to: string
  customerName?: string | null
  quoteNumber: string
  items: QuotationMailItem[]
  total: number
  notes?: string | null
}): Promise<MailResult> {
  const rowsHtml = params.items
    .map((item) => {
      const lineTotal = item.unitPrice * item.quantity
      return `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">
            <strong>${escapeHtml(item.name)}</strong>
            ${item.catalogNumber ? `<div style="font-size:12px;color:#6b7280;">Cat# ${escapeHtml(item.catalogNumber)}</div>` : ""}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatInr(item.unitPrice)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatInr(lineTotal)}</td>
        </tr>`
    })
    .join("")

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto;color:#111827;">
      <h2 style="margin-bottom:4px;">Evolve Life Sciences — Quotation ${escapeHtml(params.quoteNumber)}</h2>
      <p style="color:#4b5563;">Hello ${escapeHtml(params.customerName || "Customer")},</p>
      <p style="color:#4b5563;">Please find below our quotation for your requested items. You can also view and download this quotation from your account on our website.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:8px 12px;text-align:left;">Product</th>
            <th style="padding:8px 12px;text-align:center;">Qty</th>
            <th style="padding:8px 12px;text-align:right;">Unit Price</th>
            <th style="padding:8px 12px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding:10px 12px;text-align:right;font-weight:600;">Grand Total</td>
            <td style="padding:10px 12px;text-align:right;font-weight:700;">${formatInr(params.total)}</td>
          </tr>
        </tfoot>
      </table>
      ${params.notes ? `<p style="background:#f9fafb;padding:10px 12px;border-radius:6px;font-size:13px;color:#374151;"><strong>Notes:</strong> ${escapeHtml(params.notes)}</p>` : ""}
      <p style="color:#4b5563;font-size:13px;">To accept this quotation and proceed with the order, simply reply to this email with your confirmation.</p>
    </div>`

  const textLines = [
    `Evolve Life Sciences — Quotation ${params.quoteNumber}`,
    `Hello ${params.customerName || "Customer"},`,
    "",
    ...params.items.map(
      (i) => `- ${i.name} | Qty: ${i.quantity} × ${formatInr(i.unitPrice)} = ${formatInr(i.unitPrice * i.quantity)}`,
    ),
    "",
    `Grand Total: ${formatInr(params.total)}`,
    params.notes ? `Notes: ${params.notes}` : "",
    "Reply to this email to accept and confirm your order.",
  ].filter(Boolean)

  return sendMail(
    params.to,
    `Quotation ${params.quoteNumber} from Evolve Life Sciences`,
    html,
    textLines.join("\n"),
  )
}

export async function sendBillEmail(params: {
  to: string
  customerName?: string | null
  billNumber: string
  orderNumber: string
  quoteNumber?: string | null
  items: QuotationMailItem[]
  total: number
}): Promise<MailResult> {
  const rowsHtml = params.items
    .map((item) => {
      const lineTotal = item.unitPrice * item.quantity
      return `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">
            <strong>${escapeHtml(item.name)}</strong>
            ${item.catalogNumber ? `<div style="font-size:12px;color:#6b7280;">Cat# ${escapeHtml(item.catalogNumber)}</div>` : ""}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatInr(item.unitPrice)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatInr(lineTotal)}</td>
        </tr>`
    })
    .join("")

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto;color:#111827;">
      <h2 style="margin-bottom:4px;">Evolve Life Sciences — Bill / Invoice ${escapeHtml(params.billNumber)}</h2>
      <p style="color:#4b5563;">Hello ${escapeHtml(params.customerName || "Customer")},</p>
      <p style="color:#4b5563;">Your order <strong>${escapeHtml(params.orderNumber)}</strong>${params.quoteNumber ? ` (from quotation <strong>${escapeHtml(params.quoteNumber)}</strong>)` : ""} has been created. Here is your bill:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:8px 12px;text-align:left;">Product</th>
            <th style="padding:8px 12px;text-align:center;">Qty</th>
            <th style="padding:8px 12px;text-align:right;">Unit Price</th>
            <th style="padding:8px 12px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding:10px 12px;text-align:right;font-weight:600;">Total Amount</td>
            <td style="padding:10px 12px;text-align:right;font-weight:700;">${formatInr(params.total)}</td>
          </tr>
        </tfoot>
      </table>
      <p style="color:#4b5563;font-size:13px;">You can also view and download this bill anytime from your account under My Orders.</p>
    </div>`

  const textLines = [
    `Evolve Life Sciences — Bill ${params.billNumber}`,
    `Order: ${params.orderNumber}${params.quoteNumber ? ` | Quote: ${params.quoteNumber}` : ""}`,
    `Hello ${params.customerName || "Customer"},`,
    "",
    ...params.items.map(
      (i) => `- ${i.name} | Qty: ${i.quantity} × ${formatInr(i.unitPrice)} = ${formatInr(i.unitPrice * i.quantity)}`,
    ),
    "",
    `Total Amount: ${formatInr(params.total)}`,
  ]

  return sendMail(
    params.to,
    `Bill ${params.billNumber} for Order ${params.orderNumber} — Evolve Life Sciences`,
    html,
    textLines.join("\n"),
  )
}
