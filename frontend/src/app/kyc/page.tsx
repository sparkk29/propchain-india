"use client";

import { useState } from "react";
import { Providers } from "../providers";
import { useWallet } from "@/hooks/useWallet";
import { api } from "@/lib/api";
import { Contract, id } from "ethers";
import { ABIS, loadDeployment } from "@/lib/contracts";

function KycPage() {
  const { address, provider } = useWallet();
  const [aadhaar, setAadhaar] = useState("");
  const [pan, setPan] = useState("");
  const [msg, setMsg] = useState("");

  async function submit() {
    if (!address) return;
    await api("/api/users/kyc", {
      method: "POST",
      wallet: address,
      body: JSON.stringify({ aadhaar, pan: pan.toUpperCase() }),
    });

    if (provider) {
      const deployment = await loadDeployment();
      if (deployment.UserVerification) {
        const signer = await provider.getSigner();
        const contract = new Contract(deployment.UserVerification, ABIS.UserVerification, signer);
        const tx = await contract.submitKyc(id(`aadhaar:${aadhaar}`), id(`pan:${pan}`));
        await tx.wait();
      }
    }
    setMsg("KYC submitted (simulated). Awaiting admin verification.");
  }

  return (
    <>
      <h2>KYC Verification</h2>
      <p className="muted">Simulated Aadhaar/PAN — production uses UIDAI/NSDL APIs off-chain; only hashes on-chain.</p>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label>
          Aadhaar (12 digits, test only)
          <input value={aadhaar} onChange={(e) => setAadhaar(e.target.value)} maxLength={12} />
        </label>
        <label>
          PAN
          <input value={pan} onChange={(e) => setPan(e.target.value)} placeholder="ABCDE1234F" />
        </label>
        <button className="btn" type="submit" disabled={!address}>
          Submit KYC
        </button>
      </form>
      {msg && <p className="alert">{msg}</p>}
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <KycPage />
    </Providers>
  );
}
