import { useEffect, useMemo, useState } from "react"
import { Download, Mail } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  formatDate,
  formatMoney,
  listBills,
  resendBillEmail,
  type Bill,
} from "@/lib/api"
import { printBill } from "@/lib/printDocument"

export default function BillsPage() {
  const [bills, setBills] = useState<Bill[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [resendingId, setResendingId] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await listBills()
      setBills(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load bills")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return bills
    return bills.filter((b) => {
      const hay = [
        b.billNumber,
        b.order?.orderNumber,
        b.order?.quotation?.quoteNumber,
        b.email,
        b.user?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return hay.includes(q)
    })
  }, [bills, search])

  async function onResend(bill: Bill) {
    setResendingId(bill.id)
    setError(null)
    setNotice(null)
    try {
      const res = await resendBillEmail(bill.id)
      setBills((prev) => prev.map((b) => (b.id === bill.id ? res.bill : b)))
      setNotice(
        res.emailSent
          ? `Bill ${bill.billNumber} resent to ${bill.email}.`
          : `Bill ${bill.billNumber} resend logged. ${res.emailNote ?? ""}`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend bill email")
    } finally {
      setResendingId(null)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title="Bills"
        description="Bills automatically generated and emailed when manual orders are created from quotations."
        actions={
          <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search bill #, order #, quote #, or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <p className="text-sm text-muted-foreground">{filtered.length} bills</p>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Bill #</th>
              <th className="px-4 py-3 font-medium">Order / Quote</th>
              <th className="px-4 py-3 font-medium">Customer & Email</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Sent</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  Loading bills…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                  No bills generated yet.
                </td>
              </tr>
            ) : (
              filtered.map((bill) => (
                <tr key={bill.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{bill.billNumber}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <div>{bill.order?.orderNumber || bill.orderId.slice(0, 8)}</div>
                    {bill.order?.quotation?.quoteNumber ? (
                      <div className="text-[11px] text-muted-foreground">
                        {bill.order.quotation.quoteNumber}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{bill.user?.name || "—"}</div>
                    <div className="text-xs text-muted-foreground">{bill.email}</div>
                  </td>
                  <td className="px-4 py-3 font-medium">{formatMoney(bill.amount)}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(bill.sentAt ?? bill.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => printBill(bill)}
                      >
                        <Download className="size-3.5" />
                        PDF
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={resendingId === bill.id}
                        onClick={() => void onResend(bill)}
                      >
                        <Mail className="size-3.5" />
                        {resendingId === bill.id ? "Sending…" : "Resend"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
