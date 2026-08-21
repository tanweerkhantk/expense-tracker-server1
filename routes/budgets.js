import express from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  getBudget,
  upsertBudget
} from "../controllers/budgets.js";

const router = express.Router();

const schema = z.object({
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().min(2000).max(2100).optional(),
  amount: z.number().min(0),
  categoryBudgets: z.array(
    z.object({
      category: z.string(),
      amount: z.number().min(0)
    })
  ).optional()
});

router.use(auth);

router.get("/", getBudget);
router.post("/", validate(schema), upsertBudget);

export default router;