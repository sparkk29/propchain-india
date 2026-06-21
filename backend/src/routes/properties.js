import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { resolveWallet, requireRole } from "../middleware/auth.js";
import { uploadToIpfs, uploadJsonToIpfs } from "../services/ipfs.js";
import { getContract } from "../services/blockchain.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const propertySchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  locationCity: z.string(),
  locationState: z.string().default("India"),
  locationPincode: z.string().optional(),
  sizeSqft: z.number().positive().optional(),
  propertyType: z.string().optional(),
  legalReference: z.string().optional(),
  surveyNumber: z.string().optional(),
});

router.get("/", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT p.*, la.government_registration_number, la.survey_number
     FROM properties p
     LEFT JOIN legal_agreements la ON la.property_id = p.id AND la.agreement_type = 'sale_deed'
     ORDER BY p.created_at DESC`
  );
  res.json({ properties: rows });
});

router.get("/:id", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM properties WHERE id = $1", [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "Not found" });

  const legal = await pool.query(
    "SELECT * FROM legal_agreements WHERE property_id = $1",
    [req.params.id]
  );

  res.json({ property: rows[0], legalAgreements: legal.rows });
});

router.post(
  "/",
  resolveWallet,
  requireRole("admin", "seller"),
  upload.single("document"),
  async (req, res) => {
    const parsed = propertySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    let documentCid = req.body.documentCid || "";
    if (req.file) {
      const uploaded = await uploadToIpfs(req.file.buffer, req.file.originalname);
      documentCid = uploaded.cid;
    }

    const metadata = {
      title: parsed.data.title,
      description: parsed.data.description,
      location: {
        city: parsed.data.locationCity,
        state: parsed.data.locationState,
        pincode: parsed.data.locationPincode,
      },
      sizeSqft: parsed.data.sizeSqft,
      propertyType: parsed.data.propertyType,
      legalDisclaimer:
        "Blockchain record is a parallel trust layer. Legal title remains with government land registry and registered sale deed.",
    };

    const metaUpload = await uploadJsonToIpfs(metadata);

    let onChainId = null;
    const registry = getContract("PropertyRegistry");
    if (registry) {
      const tx = await registry.mintProperty(
        req.wallet,
        metaUpload.uri,
        documentCid ? `ipfs://${documentCid}` : "",
        parsed.data.legalReference || parsed.data.surveyNumber || "PENDING-REGISTRATION"
      );
      const receipt = await tx.wait();
      onChainId = receipt.logs?.[0] ? Number(receipt.logs[0].topics?.[1] || 0) : null;
    }

    const { rows } = await pool.query(
      `INSERT INTO properties (
        on_chain_property_id, owner_wallet, title, description,
        location_city, location_state, location_pincode, size_sqft, property_type,
        metadata_ipfs_cid, document_ipfs_cid, metadata_uri
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        onChainId,
        req.wallet,
        parsed.data.title,
        parsed.data.description,
        parsed.data.locationCity,
        parsed.data.locationState,
        parsed.data.locationPincode,
        parsed.data.sizeSqft,
        parsed.data.propertyType,
        metaUpload.cid,
        documentCid,
        metaUpload.uri,
      ]
    );

    if (parsed.data.surveyNumber || documentCid) {
      await pool.query(
        `INSERT INTO legal_agreements (
          property_id, agreement_type, survey_number, document_ipfs_cid,
          on_chain_document_hash, land_records_api_ref
        ) VALUES ($1, 'sale_deed', $2, $3, $4, $5)`,
        [
          rows[0].id,
          parsed.data.surveyNumber,
          documentCid,
          documentCid,
          "BHULEKH_API_PLACEHOLDER",
        ]
      );
    }

    res.status(201).json({
      property: rows[0],
      disclaimer: "Minted on parallel trust layer. Complete sub-registrar registration for legal ownership.",
    });
  }
);

export default router;
