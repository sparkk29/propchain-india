"use client";

import { Providers } from "../providers";

function LegalPage() {
  return (
    <>
      <h2>Legal Records (Off-chain authoritative)</h2>
      <div className="card">
        <h3>Off-chain ↔ On-chain mapping</h3>
        <ul style={{ marginLeft: "1.25rem", marginTop: "0.5rem" }}>
          <li>legal_agreements.government_registration_number → Sub-registrar deed</li>
          <li>legal_agreements.survey_number → Bhulekh / state land records API</li>
          <li>properties.on_chain_property_id → PropertyRegistry token ID</li>
          <li>documents.ipfs_cid → on-chain documentHash</li>
        </ul>
      </div>
      <div className="alert warning" style={{ marginTop: "1rem" }}>
        <strong>Government API placeholders:</strong> UIDAI (Aadhaar), state land records (Bhulekh, Dharani, Jamabandi), Sub-registrar IGRS integration — queued in government_api_queue table.
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <LegalPage />
    </Providers>
  );
}
