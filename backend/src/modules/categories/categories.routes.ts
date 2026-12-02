import { Router } from "express"
import { authenticate, authorize, validate, asyncHandler } from "../../middleware/index.js"
import { createCategorySchema, updateCategorySchema } from "./categories.validation.js"
import * as categoriesController from "./categories.controller.js"

const router = Router()

// Public
router.get("/", asyncHandler(categoriesController.list))
router.get("/:id", asyncHandler(categoriesController.getById))

// Admin only
router.post("/", authenticate, authorize("admin"), validate(createCategorySchema), asyncHandler(categoriesController.create))
router.patch("/:id", authenticate, authorize("admin"), validate(updateCategorySchema), asyncHandler(categoriesController.update))
router.delete("/:id", authenticate, authorize("admin"), asyncHandler(categoriesController.remove))

export default router
