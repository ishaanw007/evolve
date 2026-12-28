import { useMemo, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatMoney, type Quotation } from "@/lib/api"
import {
  INDIAN_STATES,
  calculateGst,
  emptyAddress,
  placeOfSupplyLabel,
  todayInputValue,
  type InvoiceAddress,
} from "@/lib/invoice"

export type InvoiceOrderPayload = {
  gstRate: 5 | 18
  placeOfSupply: string
  dueDate: string
  billingDetails: InvoiceAddress
  shippingDetails: InvoiceAddress
  items: { quotationItemId: string; hsnCode: string }[]
}

type Props = {
  quote: Quotation
  submitting: boolean
  onCancel: () => void
  onSubmit: (payload: InvoiceOrderPayload) => Promise<void>
}

function AddressFields({
  prefix,
  value,
  onChange,
}: {
  prefix: string
  value: InvoiceAddress
  onChange: (next: InvoiceAddress) => void
}) {
  const set = (key: keyof InvoiceAddress, next: string) => onChange({ ...value, [key]: next })

  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${prefix}-name`} className="text-xs">Name</Label>
        <Input id={`${prefix}-name`} value={value.name} onChange={(e) => set("name", e.target.value)} required />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${prefix}-gstin`} className="text-xs">Customer GSTIN (optional)</Label>
        <Input id={`${prefix}-gstin`} value={value.gstin} onChange={(e) => set("gstin", e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${prefix}-phone`} className="text-xs">Phone</Label>
        <Input id={`${prefix}-phone`} value={value.phone} onChange={(e) => set("phone", e.target.value)} required />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${prefix}-email`} className="text-xs">Email</Label>
        <Input id={`${prefix}-email`} type="email" value={value.email} onChange={(e) => set("email", e.target.value)} required />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${prefix}-address`} className="text-xs">Address</Label>
        <Input id={`${prefix}-address`} value={value.address} onChange={(e) => set("address", e.target.value)} required />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${prefix}-city`} className="text-xs">City</Label>
        <Input id={`${prefix}-city`} value={value.city} onChange={(e) => set("city", e.target.value)} required />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${prefix}-pin`} className="text-xs">Pincode</Label>
        <Input id={`${prefix}-pin`} value={value.pincode} onChange={(e) => set("pincode", e.target.value)} required />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${prefix}-state`} className="text-xs">State</Label>
        <select
          id={`${prefix}-state`}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={value.state}
          onChange={(e) => set("state", e.target.value)}
          required
        >
          {INDIAN_STATES.map(([code, name]) => (
            <option key={code} value={name}>
              {code}-{name}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export function InvoiceOrderForm({ quote, submitting, onCancel, onSubmit }: Props) {
  const [billing, setBilling] = useState<InvoiceAddress>(() =>
    emptyAddress({
      name: quote.user?.name ?? "",
      email: quote.email,
    }),
  )
  const [sameAsBilling, setSameAsBilling] = useState(true)
  const [shipping, setShipping] = useState<InvoiceAddress>(() =>
    emptyAddress({
      name: quote.user?.name ?? "",
      email: quote.email,
    }),
  )
  const [gstRate, setGstRate] = useState<5 | 18>(18)
  const [dueDate, setDueDate] = useState(todayInputValue())
  const [hsnCodes, setHsnCodes] = useState<Record<string, string>>(() =>
    Object.fromEntries(quote.items.map((item) => [item.id, item.product?.hsnCode ?? ""])),
  )

  const placeOfSupply = placeOfSupplyLabel(sameAsBilling ? billing.state : shipping.state)
  const taxable = useMemo(
    () => quote.items.reduce((sum, item) => sum + Number(item.unitPrice ?? 0) * item.quantity, 0),
    [quote.items],
  )
  const gst = calculateGst(taxable, gstRate, placeOfSupply)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    await onSubmit({
      gstRate,
      placeOfSupply,
      dueDate,
      billingDetails: billing,
      shippingDetails: sameAsBilling ? billing : shipping,
      items: quote.items.map((item) => ({
        quotationItemId: item.id,
        hsnCode: hsnCodes[item.id]?.trim() ?? "",
      })),
    })
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bill to</p>
        <AddressFields prefix="bill" value={billing} onChange={setBilling} />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={sameAsBilling}
          onChange={(e) => setSameAsBilling(e.target.checked)}
        />
        Ship to same as bill to
      </label>

      {!sameAsBilling ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ship to</p>
          <AddressFields prefix="ship" value={shipping} onChange={setShipping} />
        </div>
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">GST</Label>
          <div className="flex gap-3 pt-1 text-sm">
            <label className="flex items-center gap-1.5">
              <input type="radio" name="gst" checked={gstRate === 5} onChange={() => setGstRate(5)} />
              5%
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" name="gst" checked={gstRate === 18} onChange={() => setGstRate(18)} />
              18%
            </label>
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="due-date" className="text-xs">Due date</Label>
          <Input id="due-date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
        </div>
        <p className="text-xs text-muted-foreground sm:col-span-2">
          Place of supply: {placeOfSupply}. Haryana supply uses CGST + SGST. Other states use IGST.
        </p>
      </div>

      <div className="space-y-2 rounded-lg border border-border p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items and HSN</p>
        {quote.items.map((item) => (
          <div key={item.id} className="grid gap-2 sm:grid-cols-[1fr_120px] sm:items-end">
            <div>
              <p className="text-sm font-medium">{item.product?.name ?? "Product"}</p>
              <p className="text-xs text-muted-foreground">
                Qty {item.quantity} · {formatMoney(Number(item.unitPrice ?? 0) * item.quantity)}
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor={`hsn-${item.id}`} className="text-xs">HSN/SAC</Label>
              <Input
                id={`hsn-${item.id}`}
                value={hsnCodes[item.id] ?? ""}
                onChange={(e) => setHsnCodes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                required
              />
            </div>
          </div>
        ))}
        <div className="space-y-1 border-t border-border pt-2 text-sm">
          <div className="flex justify-between"><span>Taxable</span><span>{formatMoney(gst.taxableAmount)}</span></div>
          {gst.cgstAmount ? <div className="flex justify-between"><span>CGST {gstRate / 2}%</span><span>{formatMoney(gst.cgstAmount)}</span></div> : null}
          {gst.sgstAmount ? <div className="flex justify-between"><span>SGST {gstRate / 2}%</span><span>{formatMoney(gst.sgstAmount)}</span></div> : null}
          {gst.igstAmount ? <div className="flex justify-between"><span>IGST {gstRate}%</span><span>{formatMoney(gst.igstAmount)}</span></div> : null}
          <div className="flex justify-between font-semibold"><span>Amount payable</span><span>{formatMoney(gst.amountPayable)}</span></div>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Creating…" : "Create Order & Email Bill"}
        </Button>
      </div>
    </form>
  )
}
