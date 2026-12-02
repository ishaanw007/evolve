import { useEffect, useState, type FormEvent } from "react"
import { useSearchParams } from "react-router-dom"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { FormDialog, PaginationBar } from "@/components/ui/admin-helpers"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createProduct,
  deleteProduct,
  formatMoney,
  listBrands,
  listCategories,
  listProducts,
  updateProduct,
  type Brand,
  type CategoryRow,
  type Pagination,
  type Product,
  type ProductInput,
} from "@/lib/api"

const PAGE_SIZE = 20

const emptyForm: ProductInput = {
  name: "",
  description: "",
  casNumber: "",
  brandId: "",
  categoryId: "",
  price: 0,
  stock: 0,
  unit: "unit",
}

export default function ProductsPage() {
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get("q") ?? ""
  const categoryFilter = searchParams.get("category") ?? undefined

  const [products, setProducts] = useState<Product[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState(initialSearch)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<CategoryRow[]>([])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductInput>(emptyForm)
  const [saving, setSaving] = useState(false)

  async function load(nextPage = page, q = search) {
    setLoading(true)
    setError(null)
    try {
      const data = await listProducts({
        page: nextPage,
        limit: PAGE_SIZE,
        search: q.trim() || undefined,
        category: categoryFilter,
        includeInactive: true,
      })
      setProducts(data.products)
      setPagination(data.pagination)
      setPage(data.pagination.page)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(1, initialSearch)
    void listBrands({ limit: 100 })
      .then((data) => setBrands(data.brands))
      .catch(() => {})
    void listCategories({ limit: 100 })
      .then((data) => setCategories(data.categories))
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  function openEdit(product: Product) {
    setEditing(product)
    setForm({
      name: product.name,
      description: product.description ?? "",
      casNumber: product.casNumber ?? "",
      brandId: product.brandId ?? "",
      categoryId: product.categoryId ?? "",
      price: Number(product.price) || 0,
      stock: product.stock,
      unit: product.unit || "unit",
    })
    setDialogOpen(true)
  }

  async function onSave(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    if (!form.brandId || !form.categoryId) {
      setError("Please select a brand and a category.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const payload: ProductInput = {
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        casNumber: form.casNumber?.trim() || undefined,
        brandId: form.brandId,
        categoryId: form.categoryId,
        price: Number(form.price) || 0,
        stock: Number(form.stock) || 0,
        unit: form.unit?.trim() || "unit",
      }
      if (editing) {
        await updateProduct(editing.id, payload)
      } else {
        await createProduct(payload)
      }
      setDialogOpen(false)
      await load(editing ? page : 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product")
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(product: Product) {
    if (!window.confirm(`Deactivate “${product.name}”?`)) return
    setBusyId(product.id)
    try {
      await deleteProduct(product.id)
      await load(page)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title="Products"
        description={
          categoryFilter
            ? `Products in category “${categoryFilter}”.`
            : "Create, edit, and manage catalogue products."
        }
        actions={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
              Refresh
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Add product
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
          placeholder="Search products…"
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
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Brand</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  Loading products…
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No products found.
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium">{product.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {product.casNumber || product.slug}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {product.brand?.name || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {product.category?.name || "—"}
                  </td>
                  <td className="px-4 py-3 font-medium">{formatMoney(product.price)}</td>
                  <td className="px-4 py-3">{product.stock}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
                        product.isActive
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {product.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === product.id}
                        onClick={() => openEdit(product)}
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === product.id || !product.isActive}
                        onClick={() => void onDelete(product)}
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
        title={editing ? "Edit product" : "Add product"}
        description="Fill in the product details and save."
        onClose={() => setDialogOpen(false)}
      >
        <form onSubmit={onSave} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="product-name">Name</Label>
            <Input
              id="product-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-brand">Brand</Label>
            <select
              id="product-brand"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={form.brandId}
              onChange={(e) => setForm((f) => ({ ...f, brandId: e.target.value }))}
              required
            >
              <option value="">Select brand…</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-category">Category</Label>
            <select
              id="product-category"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              required
            >
              <option value="">Select category…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-price">Price</Label>
            <Input
              id="product-price"
              type="number"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-stock">Stock</Label>
            <Input
              id="product-stock"
              type="number"
              min={0}
              value={form.stock ?? 0}
              onChange={(e) => setForm((f) => ({ ...f, stock: Number(e.target.value) }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-cas">CAS number</Label>
            <Input
              id="product-cas"
              value={form.casNumber ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, casNumber: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-unit">Unit</Label>
            <Input
              id="product-unit"
              value={form.unit ?? "unit"}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="product-description">Description</Label>
            <Input
              id="product-description"
              value={form.description ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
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
