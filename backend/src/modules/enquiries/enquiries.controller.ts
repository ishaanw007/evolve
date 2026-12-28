import type { Request, Response } from "express"
import * as enquiriesService from "./enquiries.service.js"
import { queryEnquiriesSchema } from "./enquiries.validation.js"

export async function create(req: Request, res: Response) {
  const enquiry = await enquiriesService.create(req.body)
  res.status(201).json({
    id: enquiry.id,
    message: "Quote request received",
  })
}

export async function list(req: Request, res: Response) {
  const query = queryEnquiriesSchema.parse(req.query)
  res.json(await enquiriesService.list(query))
}
