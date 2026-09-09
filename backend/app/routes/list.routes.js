import { Router } from "express";
import { authenticate } from "../authorization/authorization.js";

const router = Router();

/**
 * Feature 1 stub — authenticated empty list for US-1.3 ownership foundation.
 * Full list CRUD is implemented in Feature 2.
 */
router.get("/", [authenticate], (_req, res) => {
  res.status(200).send([]);
});

export default router;
