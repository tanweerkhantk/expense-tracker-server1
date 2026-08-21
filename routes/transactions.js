import express from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  exportCSV,
  dashboard
} from "../controllers/transactions.js";

const router = express.Router();

const transactionSchema = z.object({
  amount: z.number().positive(),
  type: z.enum(["Income", "Expense"]),
  category: z.string().trim().min(1).max(100),
  account: z.string().min(1),
  note: z.string().max(500).optional(),
  date: z.coerce.date().optional(),
  attachment: z.string().optional(),
  recurring: z.boolean().optional()
});

router.use(auth);

router.get("/dashboard", dashboard);
router.get("/export", exportCSV);
router.get("/", listTransactions);
router.get("/:id", getTransaction);

router.post(
  "/",
  validate(transactionSchema),
  createTransaction
);

router.put(
  "/:id",
  validate(transactionSchema.partial()),
  updateTransaction
);

router.delete("/:id", deleteTransaction);

export default router;