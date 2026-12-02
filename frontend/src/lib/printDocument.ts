function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMoney(value: string | number) {
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function openPrintWindow(title: string, bodyHtml: string) {
  const win = window.open("", "_blank", "width=840,height=920");
  if (!win) return;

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
</html>`);
  win.document.close();
}

export type PrintableQuotation = {
  quoteNumber: string;
  email: string;
  status: string;
  total: string | number;
  notes?: string | null;
  sentAt?: string | null;
  createdAt: string;
  user?: { name?: string | null; email?: string };
  items: {
    id: string;
    quantity: number;
    unitPrice: string | number | null;
    product?: { name: string; catalogNumber?: string | null };
  }[];
};

export function downloadQuotationDocument(q: PrintableQuotation, fallbackName?: string | null) {
  const rows = q.items
    .map((item) => {
      const price = item.unitPrice != null ? Number(item.unitPrice) : null;
      const lineTotal = price != null ? price * item.quantity : null;
      return `<tr>
        <td>
          <strong>${escapeHtml(item.product?.name ?? "Product")}</strong>
          ${item.product?.catalogNumber ? `<div class="muted">Cat# ${escapeHtml(item.product.catalogNumber)}</div>` : ""}
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">${price != null ? escapeHtml(formatMoney(price)) : "Pending"}</td>
        <td class="num">${lineTotal != null ? escapeHtml(formatMoney(lineTotal)) : "Pending"}</td>
      </tr>`;
    })
    .join("");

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
          <strong>${escapeHtml(q.user?.name || fallbackName || "Customer")}</strong><br/>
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
  );
}

export type PrintableOrderBill = {
  id: string;
  orderNumber?: string | null;
  total: string | number;
  createdAt: string;
  quotation?: { quoteNumber: string; email?: string } | null;
  bill: {
    billNumber: string;
    email: string;
    amount: string | number;
    createdAt: string;
  };
  items: {
    id: string;
    quantity: number;
    price: string | number;
    product?: { name: string; catalogNumber?: string | null };
  }[];
};

export function downloadBillDocument(order: PrintableOrderBill, customerName?: string | null) {
  const rows = order.items
    .map((item) => {
      const price = Number(item.price);
      return `<tr>
        <td>
          <strong>${escapeHtml(item.product?.name ?? "Product")}</strong>
          ${item.product?.catalogNumber ? `<div class="muted">Cat# ${escapeHtml(item.product.catalogNumber)}</div>` : ""}
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">${escapeHtml(formatMoney(price))}</td>
        <td class="num">${escapeHtml(formatMoney(price * item.quantity))}</td>
      </tr>`;
    })
    .join("");

  openPrintWindow(
    `Bill ${order.bill.billNumber}`,
    `
      <div class="header">
        <div>
          <div class="brand">Evolve Life Sciences</div>
          <div class="muted">Tax Invoice / Bill</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700;font-size:16px">${escapeHtml(order.bill.billNumber)}</div>
          <div class="muted">Order: ${escapeHtml(order.orderNumber || order.id.slice(0, 8))}</div>
          ${order.quotation?.quoteNumber ? `<div class="muted">Ref Quote: ${escapeHtml(order.quotation.quoteNumber)}</div>` : ""}
          <div class="muted">Date: ${escapeHtml(formatDate(order.bill.createdAt))}</div>
        </div>
      </div>
      <div class="meta">
        <div>
          <div class="muted">Billed To</div>
          <strong>${escapeHtml(customerName || "Customer")}</strong><br/>
          ${escapeHtml(order.bill.email)}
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
            <td class="num">${escapeHtml(formatMoney(order.bill.amount))}</td>
          </tr>
        </tfoot>
      </table>
    `,
  );
}
