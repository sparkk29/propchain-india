import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { resolveWallet } from "../middleware/auth.js";

const router = Router();

router.post("/", resolveWallet, async (req, res) => {
  const schema = z.object({
    propertyId: z.string().uuid(),
    agreementIdBytes32: z.string(),
    tenantWallet: z.string(),
    monthlyRentInr: z.number().positive(),
    startDate: z.string(),
    endDate: z.string(),
    documentIpfsCid: z.string().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const start = new Date(parsed.data.startDate);
  const nextDue = new Date(start);
  nextDue.setMonth(nextDue.getMonth() + 1);

  const { rows } = await pool.query(
    `INSERT INTO rental_agreements (
      agreement_id_bytes32, property_id, owner_wallet, tenant_wallet,
      monthly_rent_inr, start_date, end_date, document_ipfs_cid, next_rent_due_at, status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'draft') RETURNING *`,
    [
      parsed.data.agreementIdBytes32,
      parsed.data.propertyId,
      req.wallet,
      parsed.data.tenantWallet.toLowerCase(),
      parsed.data.monthlyRentInr,
      parsed.data.startDate,
      parsed.data.endDate,
      parsed.data.documentIpfsCid,
      nextDue.toISOString(),
    ]
  );

  res.status(201).json({ agreement: rows[0] });
});

router.get("/due", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM rental_agreements
     WHERE status = 'active' AND next_rent_due_at <= NOW()`
  );
  res.json({ due: rows });
});

export default router;
