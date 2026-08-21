import express from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  listAccounts,
  createAccount,
  updateAccount,
  deleteAccount
} from "../controllers/accounts.js";

const router = express.Router();

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum([
    "Cash",
    "Bank Account",
    "Credit Card",
    "Wallet",
    "Savings"
  ]),
  openingBalance: z.number().min(0).optional()
});

router.use(auth);

router.get("/", listAccounts);
router.post("/", validate(schema), createAccount);
router.put("/:id", validate(schema.partial()), updateAccount);
router.delete("/:id", deleteAccount);

export default router;