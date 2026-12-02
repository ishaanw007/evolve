import type { Request, Response } from "express"
import * as quotationsService from "./quotations.service.js"

export async function create(req: Request, res: Response) {
  const quotation = await quotationsService.create(req.user!.id, req.user!.email, req.body)
  res.status(201).json(quotation)
}

export async function listMine(req: Request, res: Response) {
  const quotations = await quotationsService.listMine(req.user!.id)
  res.json(quotations)
}

export async function listAll(req: Request, res: Response) {
  const status = typeof req.query.status === "string" ? req.query.status : undefined
  const quotations = await quotationsService.listAll(status)
  res.json(quotations)
}

export async function getById(req: Request, res: Response) {
  const isAdmin = req.user!.role === "admin"
  const quotation = await quotationsService.getById(req.params.id, req.user!.id, isAdmin)
  res.json(quotation)
}

export async function setPrices(req: Request, res: Response) {
  const result = await quotationsService.setPrices(req.params.id, req.body)
  res.json(result)
}

export async function updateStatus(req: Request, res: Response) {
  const quotation = await quotationsService.updateStatus(req.params.id, req.body)
  res.json(quotation)
}
