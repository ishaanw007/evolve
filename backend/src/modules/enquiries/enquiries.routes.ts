import { Router } from "express"
import { authenticate, authorize, rateLimit, validate, asyncHandler } from "../../middleware/index.js"
import { createEnquirySchema } from "./enquiries.validation.js"
import * as enquiriesController from "./enquiries.controller.js"

const router = Router()

router.post(
  "/",
  rateLimit({ windowMs: 10 * 60 * 1000, maxRequests: 8 }),
  validate(createEnquirySchema),
  asyncHandler(enquiriesController.create),
)

router.get("/", authenticate, authorize("admin"), asyncHandler(enquiriesController.list))

export default router
