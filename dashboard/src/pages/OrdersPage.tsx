import { useEffect, useMemo, useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { FormDialog } from "@/components/ui/admin-helpers"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createOrderFromQuotation,
  formatDate,
  formatMoney,
  listOrders,
  listQuotations,
  updateOrderStatus,
  type Order,
  type OrderStatus,
  type Quotation,
} from "@/lib/api"

const STATUS_OPTIONS: Exclude<OrderStatus, "pending">[] = [
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
]

function StatusBadge({ status }: { status: OrderStatus }) {
  const tone =
    status === "delivered"
      ? "bg-emerald-500/15 text-emerald-700"
      : status === "cancelled"
        ? "bg-destructive/15 text-destructive"
        : status === "pending"
          ? "bg-amber-500/15 text-amber-800"
          : "bg-sky-500/15 text-sky-800"

  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium capitalize ${tone}`}>
      {status}
    </span>
  )
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [quotedList, setQuotedList] = useState<Quotation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedQuoteId, setSelectedQuoteId] = useState("")
  const [creating, setCreating] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [ordersData, quotesData] = await Promise.all([
        listOrders(),
        listQuotations("quoted"),
      ])
      setOrders(ordersData)
      setQuotedList(quotesData)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return orders
    return orders.filter((o) => {
      const hay = [
        o.orderNumber,
        o.id,
        o.quotation?.quoteNumber,
        o.bill?.billNumber,
        o.user?.email,
        o.user?.name,
        o.status,
        ...(o.items?.map((i) => i.product?.name) ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return hay.includes(q)
    })
  }, [orders, search])

  const selectedQuote = useMemo(
    () => quotedList.find((q) => q.id === selectedQuoteId) ?? null,
    [quotedList, selectedQuoteId],
  )

  async function onStatusChange(id: string, status: Exclude<OrderStatus, "pending">) {
    setUpdatingId(id)
    try {
      const updated = await updateOrderStatus(id, status)
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...updated } : o)))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status")
    } finally {
      setUpdatingId(null)
    }
  }

  async function onCreateManualOrder(e: FormEvent) {
    e.preventDefault()
    if (!selectedQuoteId) return
    setCreating(true)
    setError(null)
    setNotice(null)
    try {
      const res = await createOrderFromQuotation(selectedQuoteId)
      setCreateOpen(false)
      setSelectedQuoteId("")
      await load()
      setNotice(
        res.emailSent
          ? `Order ${res.order.orderNumber ?? ""} created and Bill ${res.bill.billNumber} emailed to ${res.bill.email}.`
          : `Order ${res.order.orderNumber ?? ""} and Bill ${res.bill.billNumber} created. ${res.emailNote ?? ""}`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create order")
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title="Orders"
        description="Manage orders created from accepted quotations. Creating an order automatically generates and emails a Bill."
        actions={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
              Refresh
            </Button>
            <Button
              type="button"
              onClick={() => {
                setSelectedQuoteId(quotedList[0]?.id ?? "")
                setCreateOpen(true)
              }}
            >
              <Plus className="size-4" />
              Create Order from Quotation
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search by order #, quote #, bill #, customer, or product…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <p className="text-sm text-muted-foreground">{filtered.length} orders</p>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Items</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Bill</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Placed</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  Loading orders…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No orders yet.
                </td>
              </tr>
            ) : (
              filtered.map((order) => (
                <tr key={order.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-medium">
                      {order.orderNumber || order.id.slice(0, 8)}
                    </div>
                    {order.quotation?.quoteNumber ? (
                      <div className="font-mono text-[11px] text-muted-foreground">
                        From {order.quotation.quoteNumber}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{order.user?.name || "—"}</div>
                    <div className="text-xs text-muted-foreground">{order.user?.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {(order.items ?? []).slice(0, 2).map((i) => (
                      <div key={i.id}>
                        <span className="text-foreground">{i.product?.name ?? "Product"}</span> ×{" "}
                        {i.quantity}
                      </div>
                    ))}
                    {(order.items?.length ?? 0) > 2 ? (
                      <div>+{(order.items?.length ?? 0) - 2} more</div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-medium">{formatMoney(order.total)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {order.bill?.billNumber || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1.5">
                      <StatusBadge status={order.status} />
                      <select
                        className="h-8 max-w-[140px] rounded-md border border-input bg-background px-2 text-xs"
                        value={order.status === "pending" ? "" : order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) => {
                          const value = e.target.value as Exclude<OrderStatus, "pending">
                          if (value) void onStatusChange(order.id, value)
                        }}
                      >
                        {order.status === "pending" ? (
                          <option value="">Set status…</option>
                        ) : null}
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(order.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <FormDialog
        open={createOpen}
        title="Create Manual Order from Quotation"
        description="Select a quoted quotation whose user accepted via email. All products & quoted prices will be added and a Bill will be automatically created & emailed."
        onClose={() => setCreateOpen(false)}
      >
        {quotedList.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              No priced quotations available to convert. First enter prices on a quotation request in
              the Quotations tab.
            </p>
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={onCreateManualOrder} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="select-quote">Quotation</Label>
              <select
                id="select-quote"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={selectedQuoteId}
                onChange={(e) => setSelectedQuoteId(e.target.value)}
                required
              >
                <option value="">Select a quotation…</option>
                {quotedList.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.quoteNumber} — {q.email} ({formatMoney(q.total)})
                  </option>
                ))}
              </select>
            </div>

            {selectedQuote ? (
              <div className="rounded-lg border border-border p-3 text-xs">
                <p className="mb-1.5 font-semibold text-foreground">
                  Products ({selectedQuote.items.length})
                </p>
                <ul className="space-y-1 text-muted-foreground">
                  {selectedQuote.items.map((item) => (
                    <li key={item.id} className="flex justify-between">
                      <span>
                        {item.product?.name ?? "Product"} × {item.quantity}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatMoney(Number(item.unitPrice ?? 0) * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm font-semibold text-foreground">
                  <span>Total</span>
                  <span>{formatMoney(selectedQuote.total)}</span>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating || !selectedQuoteId}>
                {creating ? "Creating…" : "Create Order & Email Bill"}
              </Button>
            </div>
          </form>
        )}
      </FormDialog>
    </div>
  )
}
