import type { Request, Response } from "express"
import * as usersService from "./users.service.js"
import { queryUsersSchema } from "./users.validation.js"

export async function list(req: Request, res: Response) {
  const query = queryUsersSchema.parse(req.query)
  res.json(await usersService.list(query))
}
