import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { resolveWallet } from "../middleware/auth.js";

const router = Router();

router.post("/", resolveWallet, async (req, res) => {
  const schema = z.object({
    propertyId: z.string().uuid(),
    dealIdBytes32: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
    sellerWallet: z.string(),
    priceWei: z.string(),
    disclaimerAccepted: z.literal(true),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  if (!parsed.data.disclaimerAccepted) {
    return res.status(400).json({
      error: "Must accept disclaimer: blockchain transfer is not legal title transfer in India",
    });
  }

  const { rows } = await pool.query(
    `INSERT INTO purchase_deals (deal_id_bytes32, property_id, buyer_wallet, seller_wallet, price_wei, disclaimer_accepted)
     VALUES ($1, $2, $3, $4, $5, true) RETURNING *`,
    [
      parsed.data.dealIdBytes32,
      parsed.data.propertyId,
      req.wallet,
      parsed.data.sellerWallet.toLowerCase(),
      parsed.data.priceWei,
    ]
  );

  res.status(201).json({ deal: rows[0] });
});

router.patch("/:dealId/status", resolveWallet, async (req, res) => {
  const { status, txHash } = req.body;
  const { rows } = await pool.query(
    `UPDATE purchase_deals SET status = $2,
      escrow_tx_hash = COALESCE($3, escrow_tx_hash),
      completion_tx_hash = COALESCE($4, completion_tx_hash),
      updated_at = NOW()
     WHERE deal_id_bytes32 = $1 RETURNING *`,
    [req.params.dealId, status, txHash, req.body.completionTxHash]
  );
  if (!rows[0]) return res.status(404).json({ error: "Not found" });
  res.json({ deal: rows[0] });
});

router.get("/", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT d.*, p.title, p.location_city FROM purchase_deals d
     JOIN properties p ON p.id = d.property_id ORDER BY d.created_at DESC`
  );
  res.json({ deals: rows });
});

export default router;
