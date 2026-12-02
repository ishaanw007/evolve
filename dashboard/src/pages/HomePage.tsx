import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Package, ShoppingCart, FileText, Receipt, Users, Tags, Award } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import SearchBar from "@/components/SearchBar"
import { PageHeader } from "@/components/layout/PageHeader"
import {
  listBills,
  listBrands,
  listCategories,
  listOrders,
  listProducts,
  listQuotations,
  listUsers,
} from "@/lib/api"

type Stat = {
  label: string
  value: string
  icon: typeof ShoppingCart
  to: string
}

export default function HomePage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<Stat[]>([
    { label: "Orders", value: "—", icon: ShoppingCart, to: "/orders" },
    { label: "Products", value: "—", icon: Package, to: "/products" },
    { label: "Categories", value: "—", icon: Tags, to: "/categories" },
    { label: "Brands", value: "—", icon: Award, to: "/brands" },
    { label: "Quotations", value: "—", icon: FileText, to: "/quotations" },
    { label: "Bills", value: "—", icon: Receipt, to: "/bills" },
    { label: "Users", value: "—", icon: Users, to: "/users" },
  ])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const [
        ordersRes,
        productsRes,
        categoriesRes,
        brandsRes,
        quotationsRes,
        billsRes,
        usersRes,
      ] = await Promise.allSettled([
        listOrders(),
        listProducts({ limit: 1, includeInactive: true }),
        listCategories({ limit: 1, includeInactive: true }),
        listBrands({ limit: 1, includeInactive: true }),
        listQuotations(),
        listBills(),
        listUsers({ limit: 1 }),
      ])

      if (cancelled) return

      setStats([
        {
          label: "Orders",
          value: ordersRes.status === "fulfilled" ? String(ordersRes.value.length) : "—",
          icon: ShoppingCart,
          to: "/orders",
        },
        {
          label: "Products",
          value:
            productsRes.status === "fulfilled"
              ? String(productsRes.value.pagination.total)
              : "—",
          icon: Package,
          to: "/products",
        },
        {
          label: "Categories",
          value:
            categoriesRes.status === "fulfilled"
              ? String(categoriesRes.value.pagination.total)
              : "—",
          icon: Tags,
          to: "/categories",
        },
        {
          label: "Brands",
          value:
            brandsRes.status === "fulfilled"
              ? String(brandsRes.value.pagination.total)
              : "—",
          icon: Award,
          to: "/brands",
        },
        {
          label: "Quotations",
          value:
            quotationsRes.status === "fulfilled" ? String(quotationsRes.value.length) : "—",
          icon: FileText,
          to: "/quotations",
        },
        {
          label: "Bills",
          value: billsRes.status === "fulfilled" ? String(billsRes.value.length) : "—",
          icon: Receipt,
          to: "/bills",
        },
        {
          label: "Users",
          value:
            usersRes.status === "fulfilled" ? String(usersRes.value.pagination.total) : "—",
          icon: Users,
          to: "/users",
        },
      ])
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <PageHeader
        title="Home"
        description="Overview of your Evolve Life Sciences admin workspace. Jump into orders, products, quotations, and more."
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">Quick links</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {stats.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => navigate(s.to)}
              className="text-left"
            >
              <Card className="transition-colors hover:bg-accent/40">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{s.label}</CardTitle>
                  <s.icon className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-semibold tracking-tight">{s.value}</div>
                  <CardDescription className="mt-1">Open {s.label.toLowerCase()}</CardDescription>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick product search</CardTitle>
          <CardDescription>Find a product and open it in the products list.</CardDescription>
        </CardHeader>
        <CardContent>
          <SearchBar
            onNavigate={(slug) => navigate(`/products?q=${encodeURIComponent(slug)}`)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
