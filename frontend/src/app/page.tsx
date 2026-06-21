"use client";

import { Providers } from "./providers";
import Link from "next/link";

function Dashboard() {
  return (
    <>
      <h2>Dashboard</h2>
      <div className="alert warning">
        <strong>Legal notice:</strong> On-chain property tokens represent a parallel trust record for due diligence and escrow coordination. Registered sale deeds and state land records (Bhulekh, Dharani, etc.) remain the legal source of title in India.
      </div>

      <div className="grid">
        <div className="card">
          <h3>Register Property</h3>
          <p className="muted">Mint on-chain asset + IPFS documents</p>
          <Link href="/properties">Go →</Link>
        </div>
        <div className="card">
          <h3>Buy / Sell</h3>
          <p className="muted">Escrow-backed ownership transfer</p>
          <Link href="/buy-sell">Go →</Link>
        </div>
        <div className="card">
          <h3>Rentals</h3>
          <p className="muted">Agreements & monthly rent</p>
          <Link href="/rentals">Go →</Link>
        </div>
        <div className="card">
          <h3>KYC</h3>
          <p className="muted">Simulated Aadhaar / PAN verification</p>
          <Link href="/kyc">Go →</Link>
        </div>
      </div>

      <section className="wireframe">
        <h3>UI Wireframe — Screen Layout</h3>
        <div className="wireframe-box">[ Header: Logo | Nav | MetaMask ]</div>
        <div className="wireframe-box">[ Legal disclaimer banner ]</div>
        <div className="wireframe-box">[ Dashboard cards / list content ]</div>
        <div className="wireframe-box">[ Action panel: forms + tx status ]</div>
        <div className="wireframe-box">[ Footer: Polygon Amoy · IPFS gateway links ]</div>
      </section>
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <Dashboard />
    </Providers>
  );
}
