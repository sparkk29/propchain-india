import dotenv from "dotenv";
import { pool } from "../db/pool.js";
import { getContract } from "../services/blockchain.js";

dotenv.config();

/**
 * Simulates monthly rent cron — run via: npm run cron:rent
 * Production: schedule with node-cron, BullMQ, or Kubernetes CronJob
 */
async function run() {
  const { rows } = await pool.query(
    `SELECT * FROM rental_agreements
     WHERE status = 'active' AND next_rent_due_at <= NOW()`
  );

  const rentalContract = getContract("RentalAgreement");

  for (const agreement of rows) {
    let onChainDue = true;
    if (rentalContract && agreement.agreement_id_bytes32) {
      try {
        onChainDue = await rentalContract.isRentDue(agreement.agreement_id_bytes32);
      } catch {
        onChainDue = true;
      }
    }

    if (onChainDue) {
      console.log(
        `[RENT DUE] Agreement ${agreement.agreement_id_bytes32} | Tenant ${agreement.tenant_wallet} | INR ${agreement.monthly_rent_inr}`
      );
      await pool.query(
        `INSERT INTO audit_logs (entity_type, entity_id, action, actor_wallet, payload)
         VALUES ('rental_agreement', $1, 'rent_reminder', $2, $3)`,
        [
          agreement.id,
          agreement.tenant_wallet,
          JSON.stringify({ monthlyRentInr: agreement.monthly_rent_inr }),
        ]
      );
    }
  }

  await pool.end();
}

run().catch(console.error);
