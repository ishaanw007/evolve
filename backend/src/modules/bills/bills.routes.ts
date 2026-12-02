import { Router } from "express"
import { authenticate, authorize, asyncHandler } from "../../middleware/index.js"
import * as billsController from "./bills.controller.js"

const router = Router()

router.get("/mine", authenticate, asyncHandler(billsController.listMine))
router.get("/", authenticate, authorize("admin"), asyncHandler(billsController.listAll))
router.post("/:id/resend", authenticate, authorize("admin"), asyncHandler(billsController.resendEmail))
router.get("/:id", authenticate, asyncHandler(billsController.getById))

export default router
