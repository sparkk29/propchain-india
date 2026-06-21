"use client";

import { Providers } from "../providers";

function AdminPage() {
  return (
    <>
      <h2>Admin</h2>
      <div className="grid">
        <div className="card">
          <h3>Verify KYC</h3>
          <p className="muted">Call UserVerification.verifyKyc(wallet, ref) on-chain</p>
        </div>
        <div className="card">
          <h3>Mint Properties</h3>
          <p className="muted">PropertyRegistry.mintProperty via API</p>
        </div>
        <div className="card">
          <h3>Assign Roles</h3>
          <p className="muted">buyer · seller · tenant · admin</p>
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <AdminPage />
    </Providers>
  );
}
