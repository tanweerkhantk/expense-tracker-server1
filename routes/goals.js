import express from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  listGoals,
  createGoal,
  updateGoal,
  deleteGoal
} from "../controllers/goals.js";

const router = express.Router();

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  targetAmount: z.number().positive(),
  currentAmount: z.number().min(0).optional(),
  targetDate: z.coerce.date().optional()
});

router.use(auth);

router.get("/", listGoals);
router.post("/", validate(schema), createGoal);
router.put("/:id", validate(schema.partial()), updateGoal);
router.delete("/:id", deleteGoal);

export default router;