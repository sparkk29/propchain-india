"use client";

import { useState } from "react";
import { Contract, id, parseEther } from "ethers";
import { Providers } from "../providers";
import { useWallet } from "@/hooks/useWallet";
import { ABIS, loadDeployment } from "@/lib/contracts";

function BuySellPage() {
  const { address, provider } = useWallet();
  const [propertyId, setPropertyId] = useState("1");
  const [price, setPrice] = useState("0.01");
  const [status, setStatus] = useState("");

  async function initiatePurchase() {
    if (!provider || !address) return;
    const deployment = await loadDeployment();
    if (!deployment.OwnershipTransfer) {
      setStatus("Contracts not deployed. Run deploy:devnet first.");
      return;
    }
    const signer = await provider.getSigner();
    const contract = new Contract(deployment.OwnershipTransfer, ABIS.OwnershipTransfer, signer);
    const dealId = id(`deal-${propertyId}-${Date.now()}`);
    const tx = await contract.initiatePurchase(dealId, BigInt(propertyId), parseEther(price));
    await tx.wait();
    setStatus(`Purchase initiated: ${dealId}`);
  }

  async function deposit() {
    if (!provider) return;
    const dealId = prompt("Enter dealId (bytes32 hex)");
    if (!dealId) return;
    const deployment = await loadDeployment();
    const signer = await provider.getSigner();
    const contract = new Contract(deployment.OwnershipTransfer, ABIS.OwnershipTransfer, signer);
    const tx = await contract.depositPurchase(dealId, { value: parseEther(price) });
    await tx.wait();
    setStatus("Deposit confirmed");
  }

  return (
    <>
      <h2>Buy / Sell (Escrow)</h2>
      <ol className="steps">
        <li>Buyer initiates purchase → escrow created</li>
        <li>Buyer deposits MATIC/POL into escrow</li>
        <li>Seller confirms transfer → registry updated, funds released</li>
        <li>Complete sub-registrar registration off-chain (legal title)</li>
      </ol>

      <div className="form" style={{ marginTop: "1.5rem" }}>
        <label>
          On-chain Property ID
          <input value={propertyId} onChange={(e) => setPropertyId(e.target.value)} />
        </label>
        <label>
          Price (POL)
          <input value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label>
          <input type="checkbox" required /> I understand blockchain transfer is not legal ownership in India
        </label>
        <button className="btn" type="button" onClick={initiatePurchase} disabled={!address}>
          Initiate Purchase
        </button>
        <button className="btn" type="button" onClick={deposit} disabled={!address}>
          Deposit to Escrow
        </button>
      </div>
      {status && <p className="alert">{status}</p>}
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <BuySellPage />
    </Providers>
  );
}
