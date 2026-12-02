import { Router } from "express"
import { authenticate, authorize, validate, asyncHandler } from "../../middleware/index.js"
import {
  createOrderFromQuotationSchema,
  createOrderSchema,
  createQuoteSchema,
  updateOrderStatusSchema,
} from "./orders.validation.js"
import * as ordersController from "./orders.controller.js"

const router = Router()

// User routes
router.post("/quote", authenticate, validate(createQuoteSchema), asyncHandler(ordersController.createQuote))
router.post("/", authenticate, validate(createOrderSchema), asyncHandler(ordersController.create))
router.get("/mine", authenticate, asyncHandler(ordersController.listMine))

// Admin routes
router.get("/", authenticate, authorize("admin"), asyncHandler(ordersController.listAll))
router.post(
  "/from-quotation/:quotationId",
  authenticate,
  authorize("admin"),
  validate(createOrderFromQuotationSchema),
  asyncHandler(ordersController.createFromQuotation),
)
router.patch("/:id/status", authenticate, authorize("admin"), validate(updateOrderStatusSchema), asyncHandler(ordersController.updateStatus))

// Shared detail
router.get("/:id", authenticate, asyncHandler(ordersController.getById))

export default router
