import express from "express";
import auth from "../middleware/auth.js";
import { analytics } from "../controllers/analytics.js";

const router = express.Router();

router.get("/", auth, analytics);

export default router;