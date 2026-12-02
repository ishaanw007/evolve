import type { Request, Response } from "express"
import * as brandsService from "./brands.service.js"
import { queryBrandsSchema } from "./brands.validation.js"

export async function list(req: Request, res: Response) {
  const query = queryBrandsSchema.parse(req.query)
  res.json(await brandsService.list(query))
}

export async function getById(req: Request, res: Response) {
  res.json(await brandsService.getById(req.params.id))
}

export async function create(req: Request, res: Response) {
  res.status(201).json(await brandsService.create(req.body))
}

export async function update(req: Request, res: Response) {
  res.json(await brandsService.update(req.params.id, req.body))
}

export async function remove(req: Request, res: Response) {
  res.json(await brandsService.remove(req.params.id))
}
