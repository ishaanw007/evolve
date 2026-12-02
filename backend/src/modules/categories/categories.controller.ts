import type { Request, Response } from "express"
import * as categoriesService from "./categories.service.js"
import { queryCategoriesSchema } from "./categories.validation.js"

export async function list(req: Request, res: Response) {
  const query = queryCategoriesSchema.parse(req.query)
  res.json(await categoriesService.list(query))
}

export async function getById(req: Request, res: Response) {
  res.json(await categoriesService.getById(req.params.id))
}

export async function create(req: Request, res: Response) {
  res.status(201).json(await categoriesService.create(req.body))
}

export async function update(req: Request, res: Response) {
  res.json(await categoriesService.update(req.params.id, req.body))
}

export async function remove(req: Request, res: Response) {
  res.json(await categoriesService.remove(req.params.id))
}
