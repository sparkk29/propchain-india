import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { resolveWallet, requireRole } from "../middleware/auth.js";

const router = Router();

router.post("/", resolveWallet, requireRole("admin", "seller"), async (req, res) => {
  const schema = z.object({
    propertyId: z.string().uuid(),
    agreementType: z.enum(["sale_deed", "lease", "mortgage", "gift_deed"]),
    governmentRegistrationNumber: z.string().optional(),
    subRegistrarOffice: z.string().optional(),
    surveyNumber: z.string().optional(),
    khataNumber: z.string().optional(),
    documentIpfsCid: z.string(),
    executionDate: z.string().optional(),
    registrationDate: z.string().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const d = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO legal_agreements (
      property_id, agreement_type, government_registration_number,
      sub_registrar_office, survey_number, khata_number, document_ipfs_cid,
      execution_date, registration_date, registration_api_ref
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [
      d.propertyId,
      d.agreementType,
      d.governmentRegistrationNumber,
      d.subRegistrarOffice,
      d.surveyNumber,
      d.khataNumber,
      d.documentIpfsCid,
      d.executionDate,
      d.registrationDate,
      "SUB_REGISTRAR_API_PLACEHOLDER",
    ]
  );

  await pool.query(
    `INSERT INTO government_api_queue (request_type, payload)
     VALUES ('land_record_lookup', $1)`,
    [
      JSON.stringify({
        surveyNumber: d.surveyNumber,
        placeholder: "STATE_LAND_RECORDS_API",
      }),
    ]
  );

  res.status(201).json({
    legalAgreement: rows[0],
    note: "This record is the off-chain legal anchor. Map on-chain property ID via on_chain_property_id.",
  });
});

router.get("/property/:propertyId", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM legal_agreements WHERE property_id = $1",
    [req.params.propertyId]
  );
  res.json({ agreements: rows });
});

export default router;
