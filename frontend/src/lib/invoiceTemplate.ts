const COMPANY = {
  name: "Evolve Life Sciences",
  gstin: "06AAPPW0546E1ZJ",
  addressLines: ["823, sector 31, Faridabad", "Faridabad, HARYANA, 121003"],
};

export type InvoiceParty = {
  name?: string | undefined;
  gstin?: string | undefined;
  address?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  pincode?: string | undefined;
  phone?: string | undefined;
  email?: string | undefined;
};

export type InvoiceData = {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string | null | undefined;
  placeOfSupply?: string | null | undefined;
  customerName: string;
  customerEmail: string;
  billing?: InvoiceParty | null | undefined;
  shipping?: InvoiceParty | null | undefined;
  gstRate: number;
  items: { name: string; hsnCode?: string | null | undefined; rate: number; quantity: number }[];
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  total: number;
};

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number) {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ""}`;
}

function threeDigits(n: number) {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  return `${hundred ? `${ONES[hundred]} Hundred` : ""}${hundred && rest ? " " : ""}${rest ? twoDigits(rest) : ""}`;
}

function amountInWords(value: number) {
  const rupees = Math.floor(Math.abs(value));
  if (rupees === 0) return "INR Zero Rupees Only.";
  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const rest = rupees % 1000;
  const parts = [
    crore ? `${threeDigits(crore)} Crore` : "",
    lakh ? `${threeDigits(lakh)} Lakh` : "",
    thousand ? `${threeDigits(thousand)} Thousand` : "",
    rest ? threeDigits(rest) : "",
  ].filter(Boolean);
  return `INR ${parts.join(" ")} Rupees Only.`;
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function num(value: number) {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function inr(value: number) {
  return `₹${num(value)}`;
}

function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function partyLines(party: InvoiceParty) {
  const cityLine = [party.city, party.state?.toUpperCase(), party.pincode].filter(Boolean).join(", ");
  return [
    party.address ? esc(party.address) : "",
    cityLine ? esc(cityLine) : "",
    party.phone ? `Ph: ${esc(party.phone)}` : "",
    party.email ? esc(party.email) : "",
  ]
    .filter(Boolean)
    .join("<br/>");
}

function isSameParty(a?: InvoiceParty | null, b?: InvoiceParty | null) {
  if (!b?.address) return true;
  return a?.address === b.address && a?.pincode === b.pincode && a?.name === b.name;
}

export function renderInvoiceHtml(data: InvoiceData) {
  const billing = data.billing?.address
    ? data.billing
    : { name: data.customerName, email: data.customerEmail };
  const showShipping = !isSameParty(data.billing, data.shipping);
  const qtyTotal = data.items.reduce((sum, item) => sum + item.quantity, 0);

  const rows = data.items
    .map((item, index) => {
      const taxable = round2(item.rate * item.quantity);
      const tax = round2((taxable * data.gstRate) / 100);
      return `<tr class="item">
        <td>${index + 1}</td>
        <td class="b">${esc(item.name)}</td>
        <td class="r">${esc(item.hsnCode || "")}</td>
        <td class="r b">${num(item.rate)}</td>
        <td class="r">${item.quantity}</td>
        <td class="r">${num(taxable)}</td>
        <td class="r">${num(tax)}${data.gstRate ? ` (${data.gstRate}%)` : ""}</td>
        <td class="r">${num(taxable + tax)}</td>
      </tr>`;
    })
    .join("");

  const fillerHeight = Math.max(40, 430 - data.items.length * 26);
  const half = data.gstRate / 2;
  const taxLines = [
    data.cgstAmount ? `<div class="line"><span>CGST ${half}%</span><span>${inr(data.cgstAmount)}</span></div>` : "",
    data.sgstAmount ? `<div class="line"><span>SGST ${half}%</span><span>${inr(data.sgstAmount)}</span></div>` : "",
    data.igstAmount ? `<div class="line"><span>IGST ${data.gstRate}%</span><span>${inr(data.igstAmount)}</span></div>` : "",
  ].join("");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Tax Invoice ${esc(data.invoiceNumber)}</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #fff; color: #111; font-family: Inter, "Helvetica Neue", Arial, sans-serif; font-size: 11px; line-height: 1.35; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 190mm; margin: 0 auto; }
  .inv { border: 1px solid #333; }
  .b { font-weight: 700; }
  .r { text-align: right; }
  .title { position: relative; text-align: center; padding: 5px 8px; border-bottom: 1px solid #333; }
  .title h1 { margin: 0; font-size: 13px; font-weight: 700; letter-spacing: 0.28em; color: #2f6fd6; }
  .title .copy { position: absolute; right: 8px; top: 7px; font-size: 8.5px; font-weight: 700; letter-spacing: 0.14em; color: #333; }
  .head { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #333; }
  .head-left { border-right: 1px solid #333; }
  .company { padding: 7px 8px; border-bottom: 1px solid #333; }
  .company .name { font-size: 12.5px; font-weight: 700; }
  .customer, .ship { padding: 7px 8px; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; }
  .meta > div { padding: 6px 8px; min-height: 38px; border-bottom: 1px solid #333; }
  .meta > div:nth-child(odd) { border-right: 1px solid #333; }
  .meta .value { margin-top: 3px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { padding: 5px 6px; font-size: 9.5px; font-weight: 700; text-align: left; border-bottom: 1px solid #333; border-right: 1px solid #333; }
  th.r { text-align: right; }
  td { padding: 5px 6px; vertical-align: top; border-right: 1px solid #333; }
  th:last-child, td:last-child { border-right: none; }
  .count { padding: 4px 8px; border-top: 1px solid #333; border-bottom: 1px solid #333; }
  .totals { padding: 4px 8px; }
  .line { display: grid; grid-template-columns: 1fr 130px 150px; text-align: right; padding: 1px 0; }
  .line span:first-child { grid-column: 2; font-weight: 700; }
  .line span:last-child { grid-column: 3; font-weight: 700; }
  .grand { display: grid; grid-template-columns: 1fr 130px 150px; text-align: right; align-items: baseline; padding: 3px 8px; border-top: 1px solid #333; }
  .grand span:first-child { grid-column: 2; font-size: 14px; font-weight: 700; }
  .grand span:last-child { grid-column: 3; font-size: 17px; font-weight: 700; }
  .words { padding: 4px 8px; border-top: 1px solid #333; border-bottom: 1px solid #333; }
  .payable { display: grid; grid-template-columns: 1fr 130px 150px; text-align: right; padding: 4px 8px; border-bottom: 1px solid #333; font-size: 12px; font-weight: 700; }
  .payable span:first-child { grid-column: 2; }
  .payable span:last-child { grid-column: 3; }
  .sign { display: grid; grid-template-columns: 2fr 1fr; height: 96px; }
  .sign > div + div { display: flex; flex-direction: column; justify-content: space-between; align-items: flex-end; padding: 6px 8px; border-left: 1px solid #333; font-size: 9px; color: #444; }
  .foot { margin-top: 6px; font-size: 9px; font-weight: 600; }
  @media print { body { padding: 0; } .page { width: auto; } }
</style>
</head>
<body>
<div class="page">
  <div class="inv">
    <div class="title">
      <h1>TAX INVOICE</h1>
      <span class="copy">ORIGINAL FOR RECIPIENT</span>
    </div>

    <div class="head">
      <div class="head-left">
        <div class="company">
          <div class="name">${esc(COMPANY.name)}</div>
          <div class="b">GSTIN: ${esc(COMPANY.gstin)}</div>
          ${COMPANY.addressLines.map((line) => `<div>${esc(line)}</div>`).join("")}
        </div>
        <div class="customer">
          <div class="b">Customer Details:</div>
          <div class="b">${esc(billing.name || data.customerName)}</div>
          ${data.billing?.gstin ? `<div class="b">GSTIN: ${esc(data.billing.gstin)}</div>` : ""}
          <div class="b">Billing Address:</div>
          <div>${partyLines(billing)}</div>
        </div>
      </div>
      <div>
        <div class="meta">
          <div><div>Invoice #:</div><div class="value">${esc(data.invoiceNumber)}</div></div>
          <div><div>Invoice Date:</div><div class="value">${esc(shortDate(data.invoiceDate))}</div></div>
          <div><div>Place of Supply:</div><div class="value">${esc(data.placeOfSupply || "")}</div></div>
          <div><div>Due Date:</div><div class="value">${esc(shortDate(data.dueDate || data.invoiceDate))}</div></div>
        </div>
        ${
          showShipping && data.shipping
            ? `<div class="ship">
          <div class="b">Shipping Address:</div>
          <div class="b">${esc(data.shipping.name || "")}</div>
          ${data.shipping.gstin ? `<div class="b">GSTIN: ${esc(data.shipping.gstin)}</div>` : ""}
          <div>${partyLines(data.shipping)}</div>
        </div>`
            : ""
        }
      </div>
    </div>

    <table>
      <colgroup>
        <col style="width:4%" /><col style="width:27%" /><col style="width:9%" /><col style="width:11%" />
        <col style="width:10%" /><col style="width:12%" /><col style="width:14%" /><col style="width:13%" />
      </colgroup>
      <thead>
        <tr>
          <th>#</th>
          <th>Item</th>
          <th class="r">HSN/SAC</th>
          <th class="r">Rate / Item</th>
          <th class="r">Qty</th>
          <th class="r">Taxable Value</th>
          <th class="r">Tax Amount</th>
          <th class="r">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
        <tr><td style="height:${fillerHeight}px"></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
      </tbody>
    </table>

    <div class="count">Total Items / Qty : ${data.items.length} / ${qtyTotal}</div>

    <div class="totals">
      <div class="line"><span>Taxable Amount</span><span>${inr(data.taxableAmount)}</span></div>
      ${taxLines}
    </div>
    <div class="grand"><span>Total</span><span>${inr(data.total)}</span></div>

    <div class="words">Total amount (in words): ${esc(amountInWords(data.total))}</div>
    <div class="payable"><span>Amount Payable:</span><span>${inr(data.total)}</span></div>

    <div class="sign">
      <div></div>
      <div>
        <span>For ${esc(COMPANY.name)}</span>
        <span>Authorized Signatory</span>
      </div>
    </div>
  </div>
  <div class="foot">Page 1 / 1 &nbsp;•&nbsp; This is a computer generated document and requires no signature.</div>
</div>
<script>window.onload = function () { window.focus(); window.print(); };</script>
</body>
</html>`;
}

export function openInvoice(data: InvoiceData) {
  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) return;
  win.document.write(renderInvoiceHtml(data));
  win.document.close();
}
