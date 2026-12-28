const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

export type Role = "user" | "admin"

export type AuthUser = {
  id: string
  email: string
  name?: string | null
  role?: Role
}

export type Pagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type Brand = {
  id: string
  name: string
  slug: string
  description: string | null
  logoUrl: string | null
  founded: string | null
  headquarters: string | null
  tagline: string | null
  isPartner: boolean
  isFeatured: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
  _count?: { products: number }
}

export type Product = {
  id: string
  name: string
  slug: string
  description: string | null
  casNumber: string | null
  hsnCode?: string | null
  price: string | number
  stock: number
  unit: string
  imageUrl: string | null
  isActive: boolean
  brandId: string | null
  brand?: Brand | null
  categoryId: string | null
  category?: CategoryRow | null
  createdAt: string
  updatedAt: string
}

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled"

export type QuotationStatus = "requested" | "quoted" | "converted" | "cancelled"

export type QuotationItem = {
  id: string
  quotationId: string
  productId: string
  quantity: number
  unitPrice: string | number | null
  product?: Product & { catalogNumber?: string | null; hsnCode?: string | null }
}

export type InvoiceAddress = {
  name?: string
  gstin?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  phone?: string
  email?: string
}

export type BillSummary = {
  id: string
  billNumber: string
  orderId: string
  userId: string
  email: string
  amount: string | number
  gstRate?: number
  taxableAmount?: string | number
  cgstAmount?: string | number
  sgstAmount?: string | number
  igstAmount?: string | number
  placeOfSupply?: string | null
  dueDate?: string | null
  billingDetails?: InvoiceAddress | null
  shippingDetails?: InvoiceAddress | null
  sentAt: string | null
  createdAt: string
}

export type Quotation = {
  id: string
  quoteNumber: string
  userId: string
  email: string
  status: QuotationStatus
  total: string | number
  notes: string | null
  sentAt: string | null
  createdAt: string
  updatedAt: string
  user?: { id: string; email: string; name: string | null }
  items: QuotationItem[]
  order?: { id: string; orderNumber: string | null; status: OrderStatus; bill?: BillSummary | null } | null
}

export type OrderItem = {
  id: string
  productId: string
  quantity: number
  price: string | number
  hsnCode?: string | null
  product?: Product & { catalogNumber?: string | null; hsnCode?: string | null }
}

export type Order = {
  id: string
  orderNumber: string | null
  userId: string
  quotationId: string | null
  status: OrderStatus
  total: string | number
  shippingAddress: Record<string, string> | null
  createdAt: string
  updatedAt: string
  user?: { id: string; email: string; name: string | null }
  quotation?: { id: string; quoteNumber: string; email: string } | null
  bill?: BillSummary | null
  items: OrderItem[]
}

export type Bill = BillSummary & {
  user?: { id: string; email: string; name: string | null }
  order: {
    id: string
    orderNumber: string | null
    status: OrderStatus
    total: string | number
    quotation?: { id: string; quoteNumber: string } | null
    items: OrderItem[]
  }
}

export type CategoryRow = {
  id: string
  name: string
  slug: string
  description: string | null
  isActive: boolean
  createdAt?: string
  updatedAt?: string
  _count?: { products: number }
}

export type ContactEnquiry = {
  id: string
  name: string
  company: string
  email: string
  phone: string
  product: string
  quantity: string | null
  message: string | null
  createdAt: string
}

export type AdminUser = {
  id: string
  email: string
  name: string | null
  role: Role
  createdAt: string
  updatedAt: string
  _count?: { orders: number }
}

interface LoginPayload {
  email: string
  password: string
}

interface AuthResponse {
  token: string
  user: AuthUser
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem("token")

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(
      (body as { message?: string }).message ?? `Request failed (${res.status})`,
    )
  }

  if (res.status === 204) {
    return undefined as T
  }

  const text = await res.text()
  if (!text) return undefined as T
  return JSON.parse(text) as T
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const data = await request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (data.user.role && data.user.role !== "admin") {
    throw new Error("Admin access required")
  }
  localStorage.setItem("token", data.token)
  return data
}

export async function logout() {
  localStorage.removeItem("token")
}

export function getToken(): string | null {
  return localStorage.getItem("token")
}

export function isAuthenticated(): boolean {
  return !!localStorage.getItem("token")
}

export function formatMoney(value: string | number, currency = "INR") {
  const amount = typeof value === "string" ? Number(value) : value
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function isQuote(order: Order) {
  return order.shippingAddress == null
}

// —— Products ——
export async function listProducts(params?: {
  page?: number
  limit?: number
  search?: string
  category?: string
  brand?: string
  includeInactive?: boolean
}) {
  const qs = new URLSearchParams()
  if (params?.page) qs.set("page", String(params.page))
  if (params?.limit) qs.set("limit", String(params.limit))
  if (params?.search) qs.set("search", params.search)
  if (params?.category) qs.set("category", params.category)
  if (params?.brand) qs.set("brand", params.brand)
  if (params?.includeInactive) qs.set("includeInactive", "true")
  const q = qs.toString()
  return request<{ products: Product[]; pagination: Pagination }>(
    `/products${q ? `?${q}` : ""}`,
  )
}

export type ProductInput = {
  name: string
  description?: string
  casNumber?: string
  brandId: string
  categoryId: string
  price: number
  stock?: number
  unit?: string
  imageUrl?: string
}

export async function createProduct(data: ProductInput) {
  return request<Product>("/products", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateProduct(
  id: string,
  data: Partial<ProductInput & { isActive: boolean }>,
) {
  return request<Product>(`/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  })
}

export async function deleteProduct(id: string) {
  return request<void>(`/products/${id}`, { method: "DELETE" })
}

// —— Orders ——
export async function listOrders() {
  return request<Order[]>("/orders")
}

export async function updateOrderStatus(id: string, status: Exclude<OrderStatus, "pending">) {
  return request<Order>(`/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  })
}

// —— Brands ——
export async function listBrands(params?: {
  page?: number
  limit?: number
  search?: string
  includeInactive?: boolean
}) {
  const qs = new URLSearchParams()
  if (params?.page) qs.set("page", String(params.page))
  if (params?.limit) qs.set("limit", String(params.limit))
  if (params?.search) qs.set("search", params.search)
  if (params?.includeInactive) qs.set("includeInactive", "true")
  const q = qs.toString()
  return request<{ brands: Brand[]; pagination: Pagination }>(
    `/brands${q ? `?${q}` : ""}`,
  )
}

export async function createBrand(data: {
  name: string
  description?: string
  logoUrl?: string
  founded?: string
  headquarters?: string
  tagline?: string
  isPartner?: boolean
  isFeatured?: boolean
}) {
  return request<Brand>("/brands", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateBrand(
  id: string,
  data: Partial<{
    name: string
    description: string
    logoUrl: string
    founded: string
    headquarters: string
    tagline: string
    isPartner: boolean
    isFeatured: boolean
    isActive: boolean
  }>,
) {
  return request<Brand>(`/brands/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  })
}

export async function deleteBrand(id: string) {
  return request<Brand>(`/brands/${id}`, { method: "DELETE" })
}

// —— Categories ——
export async function listCategories(params?: {
  page?: number
  limit?: number
  search?: string
  includeInactive?: boolean
}) {
  const qs = new URLSearchParams()
  if (params?.page) qs.set("page", String(params.page))
  if (params?.limit) qs.set("limit", String(params.limit))
  if (params?.search) qs.set("search", params.search)
  if (params?.includeInactive) qs.set("includeInactive", "true")
  const q = qs.toString()
  return request<{ categories: CategoryRow[]; pagination: Pagination }>(
    `/categories${q ? `?${q}` : ""}`,
  )
}

export async function createCategory(data: { name: string; description?: string }) {
  return request<CategoryRow>("/categories", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateCategory(
  id: string,
  data: Partial<{ name: string; description: string; isActive: boolean }>,
) {
  return request<CategoryRow>(`/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  })
}

export async function deleteCategory(id: string) {
  return request<CategoryRow>(`/categories/${id}`, { method: "DELETE" })
}

// —— Users ——
export async function listUsers(params?: {
  page?: number
  limit?: number
  search?: string
  role?: Role
}) {
  const qs = new URLSearchParams()
  if (params?.page) qs.set("page", String(params.page))
  if (params?.limit) qs.set("limit", String(params.limit))
  if (params?.search) qs.set("search", params.search)
  if (params?.role) qs.set("role", params.role)
  const q = qs.toString()
  return request<{ users: AdminUser[]; pagination: Pagination }>(
    `/users${q ? `?${q}` : ""}`,
  )
}

export async function listEnquiries(params?: {
  page?: number
  limit?: number
  search?: string
}) {
  const qs = new URLSearchParams()
  if (params?.page) qs.set("page", String(params.page))
  if (params?.limit) qs.set("limit", String(params.limit))
  if (params?.search) qs.set("search", params.search)
  const q = qs.toString()
  return request<{ enquiries: ContactEnquiry[]; pagination: Pagination }>(
    `/enquiries${q ? `?${q}` : ""}`,
  )
}

// —— Quotations ——
export async function listQuotations(status?: QuotationStatus) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ""
  return request<Quotation[]>(`/quotations${qs}`)
}

export async function priceQuotation(
  id: string,
  payload: { items: { id: string; unitPrice: number }[]; notes?: string },
) {
  return request<{ quotation: Quotation; emailSent: boolean; emailNote?: string }>(
    `/quotations/${id}/price`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  )
}

export async function updateQuotationStatus(id: string, status: QuotationStatus) {
  return request<Quotation>(`/quotations/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  })
}

export async function createOrderFromQuotation(
  quotationId: string,
  payload: {
    gstRate: 5 | 18
    placeOfSupply: string
    dueDate: string
    billingDetails: Record<string, string>
    shippingDetails: Record<string, string>
    items: { quotationItemId: string; hsnCode: string }[]
  },
) {
  return request<{
    order: Order
    bill: BillSummary
    emailSent: boolean
    emailNote?: string
  }>(`/orders/from-quotation/${quotationId}`, {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  })
}

// —— Bills ——
export async function listBills() {
  return request<Bill[]>("/bills")
}

export async function resendBillEmail(id: string) {
  return request<{ bill: Bill; emailSent: boolean; emailNote?: string }>(`/bills/${id}/resend`, {
    method: "POST",
  })
}

export { request, API_URL }
