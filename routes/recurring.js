import express from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  listRecurring,
  createRecurring,
  updateRecurring,
  deleteRecurring
} from "../controllers/recurring.js";

const router = express.Router();

const schema = z.object({
  amount: z.number().positive(),
  type: z.enum(["Income", "Expense"]),
  category: z.string().min(1),
  account: z.string().min(1),
  note: z.string().max(500).optional(),
  frequency: z.enum([
    "Daily",
    "Weekly",
    "Monthly",
    "Yearly"
  ]),
  nextOccurrence: z.coerce.date(),
  active: z.boolean().optional()
});

router.use(auth);

router.get("/", listRecurring);
router.post("/", validate(schema), createRecurring);
router.put("/:id", validate(schema.partial()), updateRecurring);
router.delete("/:id", deleteRecurring);

export default router;