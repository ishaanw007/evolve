import type { Request, Response } from "express"
import jwt from "jsonwebtoken"
import { env } from "../../config/env.js"
import * as productsService from "./products.service.js"
import { queryProductsSchema } from "./products.validation.js"

// The list route is public, so only honour includeInactive for a valid admin token.
function isAdminRequest(req: Request): boolean {
  const header = req.headers.authorization
  if (!header?.startsWith("Bearer ")) return false
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as { role?: string }
    return payload.role === "admin"
  } catch {
    return false
  }
}

export async function list(req: Request, res: Response) {
  const query = queryProductsSchema.parse(req.query)
  if (query.includeInactive && !isAdminRequest(req)) {
    query.includeInactive = false
  }
  const result = await productsService.list(query)
  res.json(result)
}

export async function getBySlug(req: Request, res: Response) {
  const product = await productsService.getBySlug(req.params.slug)
  res.json(product)
}

export async function create(req: Request, res: Response) {
  const product = await productsService.create(req.body)
  res.status(201).json(product)
}

export async function update(req: Request, res: Response) {
  const product = await productsService.update(req.params.id, req.body)
  res.json(product)
}

export async function remove(req: Request, res: Response) {
  await productsService.remove(req.params.id)
  res.status(204).end()
}
