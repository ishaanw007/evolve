import { Router } from "express"
import { authenticate, authorize, validate, asyncHandler } from "../../middleware/index.js"
import { createBrandSchema, updateBrandSchema } from "./brands.validation.js"
import * as brandsController from "./brands.controller.js"

const router = Router()

// Public
router.get("/", asyncHandler(brandsController.list))
router.get("/:id", asyncHandler(brandsController.getById))

// Admin only
router.post("/", authenticate, authorize("admin"), validate(createBrandSchema), asyncHandler(brandsController.create))
router.patch("/:id", authenticate, authorize("admin"), validate(updateBrandSchema), asyncHandler(brandsController.update))
router.delete("/:id", authenticate, authorize("admin"), asyncHandler(brandsController.remove))

export default router
