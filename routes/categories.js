import express from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  listCategories,
  createCategory,
  deleteCategory
} from "../controllers/categories.js";

const router = express.Router();

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum(["Income", "Expense"])
});

router.use(auth);

router.get("/", listCategories);
router.post("/", validate(schema), createCategory);
router.delete("/:id", deleteCategory);

export default router;