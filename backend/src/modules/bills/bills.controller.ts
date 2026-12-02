import type { Request, Response } from "express"
import * as billsService from "./bills.service.js"

export async function listAll(_req: Request, res: Response) {
  const bills = await billsService.listAll()
  res.json(bills)
}

export async function listMine(req: Request, res: Response) {
  const bills = await billsService.listMine(req.user!.id)
  res.json(bills)
}

export async function getById(req: Request, res: Response) {
  const isAdmin = req.user!.role === "admin"
  const bill = await billsService.getById(req.params.id, req.user!.id, isAdmin)
  res.json(bill)
}

export async function resendEmail(req: Request, res: Response) {
  const result = await billsService.resendEmail(req.params.id)
  res.json(result)
}
