import { Router } from "express"
import { authenticate, authorize, asyncHandler } from "../../middleware/index.js"
import * as usersController from "./users.controller.js"

const router = Router()

// Admin only
router.get("/", authenticate, authorize("admin"), asyncHandler(usersController.list))

export default router
