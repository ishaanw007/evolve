import { useEffect, useMemo, useState, type FormEvent } from "react"
import { Download, IndianRupee, ShoppingBag } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { FormDialog } from "@/components/ui/admin-helpers"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createOrderFromQuotation,
  formatDate,
  formatMoney,
  listQuotations,
  priceQuotation,
  type Quotation,
  type QuotationStatus,
} from "@/lib/api"
import { printQuotation } from "@/lib/printDocument"

function StatusBadge({ status }: { status: QuotationStatus }) {
  const tone =
    status === "converted"
      ? "bg-emerald-500/15 text-emerald-700"
      : status === "quoted"
        ? "bg-sky-500/15 text-sky-800"
        : status === "cancelled"
          ? "bg-destructive/15 text-destructive"
          : "bg-amber-500/15 text-amber-800"

  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium capitalize ${tone}`}>
      {status}
    </span>
  )
}

export default function QuotationsPage() {
  const [quotes, setQuotes] = useState<Quotation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<QuotationStatus | "all">("all")

  // Price entry modal state
  const [pricingQuote, setPricingQuote] = useState<Quotation | null>(null)
  const [unitPrices, setUnitPrices] = useState<Record<string, string>>({})
  const [notes, setNotes] = useState("")
  const [savingPrice, setSavingPrice] = useState(false)

  // Convert-to-order modal state
  const [convertingQuote, setConvertingQuote] = useState<Quotation | null>(null)
  const [address, setAddress] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
  })
  const [creatingOrder, setCreatingOrder] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await listQuotations()
      setQuotes(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load quotations")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return quotes.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false
      if (!q) return true
      const hay = [
        row.quoteNumber,
        row.id,
        row.email,
        row.user?.name,
        row.status,
        ...row.items.map((i) => i.product?.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return hay.includes(q)
    })
  }, [quotes, search, statusFilter])

  function openPriceDialog(quote: Quotation) {
    setPricingQuote(quote)
    const map: Record<string, string> = {}
    for (const item of quote.items) {
      map[item.id] = item.unitPrice != null ? String(item.unitPrice) : ""
    }
    setUnitPrices(map)
    setNotes(quote.notes ?? "")
    setError(null)
    setNotice(null)
  }

  const computedTotal = useMemo(() => {
    if (!pricingQuote) return 0
    return pricingQuote.items.reduce((sum, item) => {
      const val = Number(unitPrices[item.id])
      return sum + (Number.isFinite(val) && val >= 0 ? val * item.quantity : 0)
    }, 0)
  }, [pricingQuote, unitPrices])

  async function onSubmitPrices(e: FormEvent) {
    e.preventDefault()
    if (!pricingQuote) return
    setSavingPrice(true)
    setError(null)
    setNotice(null)
    try {
      const items = pricingQuote.items.map((item) => {
        const val = Number(unitPrices[item.id])
        if (!Number.isFinite(val) || val < 0) {
          throw new Error(`Enter a valid price for ${item.product?.name ?? "item"}`)
        }
        return { id: item.id, unitPrice: val }
      })

      const res = await priceQuotation(pricingQuote.id, { items, notes })
      setQuotes((prev) => prev.map((q) => (q.id === pricingQuote.id ? res.quotation : q)))
      setPricingQuote(null)
      setNotice(
        res.emailSent
          ? `Quotation ${res.quotation.quoteNumber} saved and emailed to ${res.quotation.email}.`
          : `Quotation ${res.quotation.quoteNumber} saved. ${res.emailNote ?? ""}`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save quotation prices")
    } finally {
      setSavingPrice(false)
    }
  }

  function openConvertDialog(quote: Quotation) {
    setConvertingQuote(quote)
    setAddress({
      name: quote.user?.name ?? "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      phone: "",
    })
    setError(null)
    setNotice(null)
  }

  async function onCreateOrder(e: FormEvent) {
    e.preventDefault()
    if (!convertingQuote) return
    setCreatingOrder(true)
    setError(null)
    setNotice(null)
    try {
      const hasAddress = Object.values(address).some((v) => v.trim().length > 0)
      const res = await createOrderFromQuotation(
        convertingQuote.id,
        hasAddress ? { shippingAddress: address } : undefined,
      )
      setConvertingQuote(null)
      await load()
      setNotice(
        res.emailSent
          ? `Order ${res.order.orderNumber ?? ""} created. Bill ${res.bill.billNumber} automatically generated and emailed to ${res.bill.email}.`
          : `Order ${res.order.orderNumber ?? ""} and Bill ${res.bill.billNumber} created. ${res.emailNote ?? ""}`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create order from quotation")
    } finally {
      setCreatingOrder(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title="Quotations"
        description="Review customer quote requests, enter product prices to email the quotation, and convert accepted quotes into orders."
        actions={
          <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search quote #, customer, or product…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as QuotationStatus | "all")}
          >
            <option value="all">All statuses</option>
            <option value="requested">Requested</option>
            <option value="quoted">Quoted</option>
            <option value="converted">Converted</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <p className="text-sm text-muted-foreground">{filtered.length} quotations</p>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[840px] text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Quote #</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Requested Products</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Requested</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  Loading quotations…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No quotations found.
                </td>
              </tr>
            ) : (
              filtered.map((quote) => (
                <tr key={quote.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{quote.quoteNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{quote.user?.name || "—"}</div>
                    <div className="text-xs text-muted-foreground">{quote.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <ul className="space-y-0.5 text-xs text-muted-foreground">
                      {quote.items.slice(0, 3).map((item) => (
                        <li key={item.id}>
                          <span className="text-foreground">{item.product?.name ?? "Product"}</span>{" "}
                          × {item.quantity}
                          {item.unitPrice != null ? ` @ ${formatMoney(item.unitPrice)}` : ""}
                        </li>
                      ))}
                      {quote.items.length > 3 ? (
                        <li>+{quote.items.length - 3} more</li>
                      ) : null}
                    </ul>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {quote.status === "requested" ? "Pending" : formatMoney(quote.total)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={quote.status} />
                    {quote.order?.orderNumber ? (
                      <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                        {quote.order.orderNumber}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(quote.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {quote.status !== "converted" && quote.status !== "cancelled" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant={quote.status === "requested" ? "default" : "outline"}
                          onClick={() => openPriceDialog(quote)}
                        >
                          <IndianRupee className="size-3.5" />
                          {quote.status === "requested" ? "Enter Prices" : "Edit Prices"}
                        </Button>
                      ) : null}

                      {quote.status === "quoted" ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openConvertDialog(quote)}
                        >
                          <ShoppingBag className="size-3.5" />
                          Create Order
                        </Button>
                      ) : null}

                      {quote.status === "quoted" || quote.status === "converted" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => printQuotation(quote)}
                        >
                          <Download className="size-3.5" />
                          PDF
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Enter / Edit Quotation Prices Dialog */}
      <FormDialog
        open={Boolean(pricingQuote)}
        title={`Price Quotation ${pricingQuote?.quoteNumber ?? ""}`}
        description={
          pricingQuote
            ? `Enter manual unit prices for ${pricingQuote.email}. Saving sends the quotation email to the user.`
            : undefined
        }
        onClose={() => setPricingQuote(null)}
      >
        {pricingQuote ? (
          <form onSubmit={onSubmitPrices} className="space-y-4">
            <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {pricingQuote.items.map((item) => {
                const val = Number(unitPrices[item.id])
                const lineTotal = Number.isFinite(val) && val >= 0 ? val * item.quantity : 0
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-[1fr_110px] items-center gap-3 rounded-lg border border-border p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.product?.name ?? "Product"}</p>
                      <p className="text-xs text-muted-foreground">
                        Qty: {item.quantity}
                        {item.product?.catalogNumber ? ` · Cat# ${item.product.catalogNumber}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Line total: {formatMoney(lineTotal)}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`price-${item.id}`} className="text-xs">
                        Unit Price (₹)
                      </Label>
                      <Input
                        id={`price-${item.id}`}
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        placeholder="0.00"
                        value={unitPrices[item.id] ?? ""}
                        onChange={(e) =>
                          setUnitPrices((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quote-notes">Notes / Validity (optional)</Label>
              <Input
                id="quote-notes"
                placeholder="e.g. Prices valid for 15 days. GST extra."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">
              <span className="font-medium">Grand Total</span>
              <span className="text-base font-semibold">{formatMoney(computedTotal)}</span>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPricingQuote(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingPrice}>
                {savingPrice ? "Saving & Sending…" : "Save & Email Quotation"}
              </Button>
            </div>
          </form>
        ) : null}
      </FormDialog>

      {/* Convert Accepted Quotation -> Manual Order + Auto Bill Dialog */}
      <FormDialog
        open={Boolean(convertingQuote)}
        title={`Create Order from ${convertingQuote?.quoteNumber ?? ""}`}
        description={
          convertingQuote
            ? `Creates a manual order with all ${convertingQuote.items.length} products and automatically generates & emails the Bill to ${convertingQuote.email}.`
            : undefined
        }
        onClose={() => setConvertingQuote(null)}
      >
        {convertingQuote ? (
          <form onSubmit={onCreateOrder} className="space-y-4">
            <div className="rounded-lg border border-border p-3 text-sm">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Order Items
              </p>
              <ul className="space-y-1.5 text-xs">
                {convertingQuote.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.product?.name ?? "Product"} × {item.quantity}
                    </span>
                    <span className="shrink-0 font-medium">
                      {formatMoney(Number(item.unitPrice ?? 0) * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-border pt-2 font-semibold">
                <span>Total</span>
                <span>{formatMoney(convertingQuote.total)}</span>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="ship-name" className="text-xs">
                  Shipping Name (optional)
                </Label>
                <Input
                  id="ship-name"
                  value={address.name}
                  onChange={(e) => setAddress((a) => ({ ...a, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="ship-addr" className="text-xs">
                  Address (optional)
                </Label>
                <Input
                  id="ship-addr"
                  value={address.address}
                  onChange={(e) => setAddress((a) => ({ ...a, address: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ship-city" className="text-xs">
                  City
                </Label>
                <Input
                  id="ship-city"
                  value={address.city}
                  onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ship-phone" className="text-xs">
                  Phone
                </Label>
                <Input
                  id="ship-phone"
                  value={address.phone}
                  onChange={(e) => setAddress((a) => ({ ...a, phone: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setConvertingQuote(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingOrder}>
                {creatingOrder ? "Creating Order & Bill…" : "Create Order & Email Bill"}
              </Button>
            </div>
          </form>
        ) : null}
      </FormDialog>
    </div>
  )
}
