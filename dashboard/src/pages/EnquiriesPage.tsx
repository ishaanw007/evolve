import { useEffect, useState } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDate, listEnquiries, type ContactEnquiry } from "@/lib/api"

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [total, setTotal] = useState(0)

  async function load(q = search) {
    setLoading(true)
    setError(null)
    try {
      const data = await listEnquiries({
        limit: 100,
        search: q.trim() || undefined,
      })
      setEnquiries(data.enquiries)
      setTotal(data.pagination.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load enquiries")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title="Enquiries"
        description="Quote requests submitted from the Contact Us form."
        actions={
          <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault()
          void load()
        }}
      >
        <Input
          placeholder="Search by name, company, email, phone or product…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={loading}>
          Search
        </Button>
        <p className="text-sm text-muted-foreground sm:ml-auto">{total} enquiries</p>
      </form>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Message</th>
              <th className="px-4 py-3 font-medium">Received</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                  Loading enquiries…
                </td>
              </tr>
            ) : enquiries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                  No enquiries yet.
                </td>
              </tr>
            ) : (
              enquiries.map((enquiry) => (
                <tr key={enquiry.id} className="border-b align-top last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium">{enquiry.name}</div>
                    <div className="text-xs text-muted-foreground">{enquiry.company}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{enquiry.email}</div>
                    <div className="text-xs text-muted-foreground">{enquiry.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{enquiry.product}</div>
                    {enquiry.quantity ? (
                      <div className="mt-1 text-xs text-muted-foreground">Qty: {enquiry.quantity}</div>
                    ) : null}
                  </td>
                  <td className="max-w-sm px-4 py-3 text-muted-foreground">
                    {enquiry.message || "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                    {formatDate(enquiry.createdAt)}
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
