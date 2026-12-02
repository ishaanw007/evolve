import { Router } from "express"
import { authenticate, authorize, validate, asyncHandler } from "../../middleware/index.js"
import {
  createQuotationSchema,
  priceQuotationSchema,
  updateQuotationStatusSchema,
} from "./quotations.validation.js"
import * as quotationsController from "./quotations.controller.js"

const router = Router()

// User routes
router.post("/", authenticate, validate(createQuotationSchema), asyncHandler(quotationsController.create))
router.get("/mine", authenticate, asyncHandler(quotationsController.listMine))

// Admin routes (put / before /:id so Express matches properly)
router.get("/", authenticate, authorize("admin"), asyncHandler(quotationsController.listAll))
router.patch(
  "/:id/price",
  authenticate,
  authorize("admin"),
  validate(priceQuotationSchema),
  asyncHandler(quotationsController.setPrices),
)
router.patch(
  "/:id/status",
  authenticate,
  authorize("admin"),
  validate(updateQuotationStatusSchema),
  asyncHandler(quotationsController.updateStatus),
)

// Shared detail (own quotation or admin)
router.get("/:id", authenticate, asyncHandler(quotationsController.getById))

export default router
