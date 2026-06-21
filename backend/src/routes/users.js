import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { resolveWallet } from "../middleware/auth.js";
import { hashKyc } from "../services/blockchain.js";

const router = Router();

const registerSchema = z.object({
  role: z.enum(["admin", "buyer", "seller", "tenant"]),
  fullName: z.string().min(2),
  email: z.string().email().optional(),
  phone: z.string().optional(),
});

router.post("/register", resolveWallet, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { role, fullName, email, phone } = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO users (wallet_address, role, full_name, email, phone)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (wallet_address) DO UPDATE SET role = $2, full_name = $3, updated_at = NOW()
     RETURNING *`,
    [req.wallet, role, fullName, email, phone]
  );

  res.status(201).json({ user: rows[0] });
});

router.post("/kyc", resolveWallet, async (req, res) => {
  const schema = z.object({
    aadhaar: z.string().min(12).max(12),
    pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid KYC data (simulated validation)" });
  }

  const aadhaarHash = hashKyc(`aadhaar:${parsed.data.aadhaar}`);
  const panHash = hashKyc(`pan:${parsed.data.pan}`);

  const { rows } = await pool.query(
    `UPDATE users SET kyc_status = 'pending', aadhaar_hash = $2, pan_hash = $3, updated_at = NOW()
     WHERE LOWER(wallet_address) = $1 RETURNING *`,
    [req.wallet, aadhaarHash, panHash]
  );

  if (!rows[0]) {
    return res.status(404).json({ error: "Register first" });
  }

  await pool.query(
    `INSERT INTO government_api_queue (request_type, payload)
     VALUES ('uidai_verify', $1)`,
    [JSON.stringify({ wallet: req.wallet, placeholder: "UIDAI_API_INTEGRATION" })]
  );

  res.json({
    message: "KYC submitted (simulated). Admin verification required.",
    aadhaarHash,
    panHash,
    disclaimer:
      "On-chain stores only hashes. Aadhaar/PAN are never written to blockchain in production without legal compliance.",
  });
});

router.get("/me", resolveWallet, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, wallet_address, role, kyc_status, full_name, email, created_at FROM users WHERE LOWER(wallet_address) = $1",
    [req.wallet]
  );
  if (!rows[0]) return res.status(404).json({ error: "Not found" });
  res.json({ user: rows[0] });
});

export default router;
