import { useEffect, useState, type FormEvent } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { FormDialog, PaginationBar } from "@/components/ui/admin-helpers"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createBrand,
  deleteBrand,
  listBrands,
  updateBrand,
  type Brand,
  type Pagination,
} from "@/lib/api"

const PAGE_SIZE = 20

type BrandForm = {
  name: string
  description: string
  tagline: string
  isPartner: boolean
  isFeatured: boolean
}

const emptyForm: BrandForm = {
  name: "",
  description: "",
  tagline: "",
  isPartner: false,
  isFeatured: false,
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Brand | null>(null)
  const [form, setForm] = useState<BrandForm>(emptyForm)
  const [saving, setSaving] = useState(false)

  async function load(nextPage = page, q = search) {
    setLoading(true)
    setError(null)
    try {
      const data = await listBrands({
        page: nextPage,
        limit: PAGE_SIZE,
        search: q.trim() || undefined,
        includeInactive: true,
      })
      setBrands(data.brands)
      setPagination(data.pagination)
      setPage(data.pagination.page)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load brands")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  function openEdit(brand: Brand) {
    setEditing(brand)
    setForm({
      name: brand.name,
      description: brand.description ?? "",
      tagline: brand.tagline ?? "",
      isPartner: brand.isPartner,
      isFeatured: brand.isFeatured,
    })
    setDialogOpen(true)
  }

  async function onSave(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    setError(null)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        tagline: form.tagline.trim() || undefined,
        isPartner: form.isPartner,
        isFeatured: form.isFeatured,
      }
      if (editing) {
        await updateBrand(editing.id, payload)
      } else {
        await createBrand(payload)
      }
      setDialogOpen(false)
      await load(editing ? page : 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save brand")
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(brand: Brand) {
    if (!window.confirm(`Deactivate brand “${brand.name}”?`)) return
    setBusyId(brand.id)
    try {
      await deleteBrand(brand.id)
      await load(page)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete brand")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title="Brands"
        description="Create, edit, and manage brands, partners, and featured manufacturers."
        actions={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
              Refresh
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Add brand
            </Button>
          </div>
        }
      />

      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault()
          void load(1)
        }}
      >
        <Input
          placeholder="Search brands…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={loading}>
          Search
        </Button>
      </form>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Brand</th>
              <th className="px-4 py-3 font-medium">Products</th>
              <th className="px-4 py-3 font-medium">Flags</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  Loading brands…
                </td>
              </tr>
            ) : brands.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  No brands yet.
                </td>
              </tr>
            ) : (
              brands.map((brand) => (
                <tr key={brand.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium">{brand.name}</div>
                    <div className="text-xs text-muted-foreground">{brand.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {brand._count?.products ?? 0}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {[brand.isPartner ? "Partner" : null, brand.isFeatured ? "Featured" : null]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
                        brand.isActive
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {brand.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === brand.id}
                        onClick={() => openEdit(brand)}
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === brand.id || !brand.isActive}
                        onClick={() => void onDelete(brand)}
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={(p) => void load(p)}
      />

      <FormDialog
        open={dialogOpen}
        title={editing ? "Edit brand" : "Add brand"}
        description="Brand records can be linked to products by name."
        onClose={() => setDialogOpen(false)}
      >
        <form onSubmit={onSave} className="grid gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="brand-name">Name</Label>
            <Input
              id="brand-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand-description">Description</Label>
            <Input
              id="brand-description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand-tagline">Tagline</Label>
            <Input
              id="brand-tagline"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            />
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isPartner}
                onChange={(e) => setForm((f) => ({ ...f, isPartner: e.target.checked }))}
              />
              Partner
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
              />
              Featured
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create"}
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}
