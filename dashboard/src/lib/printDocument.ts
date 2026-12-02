import { formatDate, formatMoney, type Bill, type Quotation } from "@/lib/api"

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function openPrintWindow(title: string, bodyHtml: string) {
  const win = window.open("", "_blank", "width=840,height=920")
  if (!win) return

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #111827; padding: 32px; max-width: 780px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 20px; font-weight: 700; }
    .muted { color: #6b7280; font-size: 13px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; }
    th { text-align: left; background: #f3f4f6; padding: 10px; border-bottom: 1px solid #d1d5db; }
    td { padding: 10px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
    .num { text-align: right; }
    .total-row td { font-weight: 700; font-size: 15px; border-top: 2px solid #111827; }
    .notes { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px; font-size: 13px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`)
  win.document.close()
}

export function printQuotation(q: Quotation) {
  const rows = q.items
    .map((item) => {
      const price = item.unitPrice != null ? Number(item.unitPrice) : null
      const lineTotal = price != null ? price * item.quantity : null
      return `<tr>
        <td>
          <strong>${escapeHtml(item.product?.name ?? "Product")}</strong>
          ${item.product?.catalogNumber ? `<div class="muted">Cat# ${escapeHtml(item.product.catalogNumber)}</div>` : ""}
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">${price != null ? escapeHtml(formatMoney(price)) : "Pending"}</td>
        <td class="num">${lineTotal != null ? escapeHtml(formatMoney(lineTotal)) : "Pending"}</td>
      </tr>`
    })
    .join("")

  openPrintWindow(
    `Quotation ${q.quoteNumber}`,
    `
      <div class="header">
        <div>
          <div class="brand">Evolve Life Sciences</div>
          <div class="muted">Formal Quotation</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700;font-size:16px">${escapeHtml(q.quoteNumber)}</div>
          <div class="muted">Date: ${escapeHtml(formatDate(q.sentAt ?? q.createdAt))}</div>
        </div>
      </div>
      <div class="meta">
        <div>
          <div class="muted">Quoted To</div>
          <strong>${escapeHtml(q.user?.name || "Customer")}</strong><br/>
          ${escapeHtml(q.email)}
        </div>
        <div style="text-align:right">
          <div class="muted">Status</div>
          <strong style="text-transform:capitalize">${escapeHtml(q.status)}</strong>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th class="num">Qty</th>
            <th class="num">Unit Price</th>
            <th class="num">Line Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="3" class="num">Grand Total</td>
            <td class="num">${escapeHtml(formatMoney(q.total))}</td>
          </tr>
        </tfoot>
      </table>
      ${q.notes ? `<div class="notes"><strong>Notes:</strong> ${escapeHtml(q.notes)}</div>` : ""}
    `,
  )
}

export function printBill(bill: Bill) {
  const rows = (bill.order?.items ?? [])
    .map((item) => {
      const price = Number(item.price)
      return `<tr>
        <td>
          <strong>${escapeHtml(item.product?.name ?? "Product")}</strong>
          ${item.product?.catalogNumber ? `<div class="muted">Cat# ${escapeHtml(item.product.catalogNumber)}</div>` : ""}
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">${escapeHtml(formatMoney(price))}</td>
        <td class="num">${escapeHtml(formatMoney(price * item.quantity))}</td>
      </tr>`
    })
    .join("")

  openPrintWindow(
    `Bill ${bill.billNumber}`,
    `
      <div class="header">
        <div>
          <div class="brand">Evolve Life Sciences</div>
          <div class="muted">Tax Invoice / Bill</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700;font-size:16px">${escapeHtml(bill.billNumber)}</div>
          <div class="muted">Order: ${escapeHtml(bill.order?.orderNumber || bill.orderId.slice(0, 8))}</div>
          ${bill.order?.quotation?.quoteNumber ? `<div class="muted">Ref Quote: ${escapeHtml(bill.order.quotation.quoteNumber)}</div>` : ""}
          <div class="muted">Date: ${escapeHtml(formatDate(bill.createdAt))}</div>
        </div>
      </div>
      <div class="meta">
        <div>
          <div class="muted">Billed To</div>
          <strong>${escapeHtml(bill.user?.name || "Customer")}</strong><br/>
          ${escapeHtml(bill.email)}
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th class="num">Qty</th>
            <th class="num">Unit Price</th>
            <th class="num">Line Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="3" class="num">Total Amount</td>
            <td class="num">${escapeHtml(formatMoney(bill.amount))}</td>
          </tr>
        </tfoot>
      </table>
    `,
  )
}
