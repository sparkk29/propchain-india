"use client";

import { Providers } from "../providers";

function RentalsPage() {
  return (
    <>
      <h2>Rental Agreements</h2>
      <ol className="steps">
        <li>Owner creates agreement on-chain + uploads lease to IPFS</li>
        <li>Tenant signs agreement</li>
        <li>Tenant pays rent monthly via payRent()</li>
        <li>Cron job (backend) sends reminders for due rent</li>
      </ol>
      <div className="alert">
        Register lease under state rent control / registration laws where applicable. Model Tenancy Act compliance is off-chain.
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <RentalsPage />
    </Providers>
  );
}
