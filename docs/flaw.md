# Flaws, threats, and warnings

This is an **honest risk register** for the MVP. Read it before demoing to investors, government, or end users.

MVP scope: [discussion.md](./discussion.md) · Legal stance: blockchain is **not** title.

**Legend:** Severity = Impact × Likelihood in the *current* code. *MVP-accepted* means we ship Amoy demo **knowing** this exists.

---

## Critical — do not ignore when talking about the product

### F1. Blockchain is not legal ownership (India)

| | |
|--|--|
| **Threat** | Users, buyers, or marketers treat `ownerOf(id)` as a sale deed. |
| **Why it matters** | Title in India comes from **registered documents** and **state land records**, not Polygon. |
| **Impact** | Fraud claims, regulatory action, buyers paying for “NFT ownership” of land they do not own. |
| **MVP control** | Disclaimer banner, deal `disclaimerAccepted`, `legalReference` string, docs. |
| **Residual** | Controls are UX, not law. Anyone can still screenshot an explorer and lie. |
| **Do not** | Name the product “digital title”, “government registry”, or “legal NFT land”. |

### F2. API auth is spoofable

| | |
|--|--|
| **Threat** | Client sets `x-wallet-address` to any `0x…` and acts as that user off-chain. |
| **Why it matters** | Register, KYC status, deal rows, rental rows, “admin” DB role are not cryptographically bound. |
| **Impact** | Fake KYC rows, stolen listings in Postgres, confused demo if two people share a URL. |
| **MVP-accepted** | Yes, for local/Amoy demo only. |
| **Must fix before real users** | SIWE / signed session — see [futureimplementation.md](./futureimplementation.md). |
| **Note** | **On-chain** actions still need the real private key. The hole is the **backend**, not `confirmTransfer`. |

### F3. Real Aadhaar/PAN handling

| | |
|--|--|
| **Threat** | Logging or storing raw Aadhaar/PAN; calling unofficial “UIDAI APIs”. |
| **Impact** | DPDP / Aadhaar Act exposure; phishing risk if the UI looks official. |
| **Rule** | Simulated IDs in MVP. Production: hashes only + licensed KYC provider. Never put PAN/Aadhaar **values** on-chain. |

---

## High — escrow and funds

### F4. Funds can sit in escrow with no timeout

Seller can refuse `confirmTransfer` after deposit. Buyer depends on `cancelPurchase` (seller/admin cooperation or buyer cancel if coded). Confirm cancellation always refunds **and** cannot be front-run into a release. **MVP:** document this; **later:** deadline auto-refund.

### F5. Native POL only

Price in test POL is meaningless vs INR property value. Users may send **wrong amount** or the **wrong network**. **Mitigation in demo:** show chain ID + “test POL only”. Mainnet POL escrow is still not rupee settlement and may trigger **payments/escrow licensing** questions.

### F6. Reentrancy / contract risk

Guards exist on payable paths. This is **not** an audit. **Do not** put mainnet POL in these contracts without a third-party review. UUPS admin can upgrade implementation — a **compromised deployer key** is a total loss.

### F7. Upgrade / admin key

`DEFAULT_ADMIN_ROLE` = deployer EOA. Stolen key ⇒ mint anything, verify fake KYC, upgrade to draining logic. **MVP-accepted** on Amoy. **Mainnet:** multisig + timelock.

---

## Medium — integrity and operations

### F8. IPFS is not a vault

Unpinned CIDs disappear. Anyone can upload a **fake deed** PDF. Hash proves *that file*, not that a sub-registrar issued it. **Do not** treat IPFS as government records.

### F9. Owner list on registry is append-only

`_ownedProperties[user]` **pushes** on transfer and does not remove the ID from the previous owner’s array. `getOwnedProperties` can **lie** (stale IDs). Trust `ownerOf` / `getProperty`. Fix in a later contract version (careful with upgrades).

### F10. Dual writes can diverge

Mint/KYC can succeed **on-chain** and fail **in Postgres** (or the reverse if deployer key is missing). MVP has no reconciler. Indexer is future work.

### F11. Soft KYC

Unverified wallets can still call `initiatePurchase`. Fine for demo; **unsafe** if you later imply “KYC’d marketplace”.

### F12. Header `requireRole` ≠ on-chain roles

DB `users.role` and `UserVerification` roles can disagree. Admin in Postgres is not necessarily `ADMIN_ROLE` on-chain.

### F13. Cron “auto rent” is a reminder

`payRent` is a **user transaction**. Cron does not move money. Marketing “automated rent” without this caveat is misleading.

### F14. Third-party RPC / faucet / Infura

Public Amoy RPC can lag or rate-limit. Private keys in `.env` on a laptop are ordinary secret-leak risk. Never commit `.env`.

---

## Low / demo awkwardness

| ID | Issue |
|----|--------|
| F15 | Buyer names the price — no on-chain listing. |
| F16 | Admin/rental UIs are thin; easy to skip a step and think the product is broken. |
| F17 | No pagination, no search, no map. |
| F18 | `npm audit` noise in Hardhat deps — review before production freeze. |

---

## Threat model (short)

```mermaid
flowchart TB
    subgraph In scope MVP
        PHISH[Fake listing / fake deed PDF]
        CONFUSE[User thinks NFT is title]
        SPOOF[Spoofed API wallet header]
        STUCK[Escrow stuck]
    end
    subgraph Out of scope until mainnet
        HACK[Deployer key theft]
        DRAIN[Malicious upgrade]
        REG[Pretending to be UIDAI / IGRS]
    end
```

| Attacker | Goal | MVP answer |
|----------|------|------------|
| Confused user | “I own this house now” | Disclaimers; never demo as title |
| Griefing seller | Lock buyer funds | Manual cancel; no timeout yet |
| Script kiddie | Forge `/api/users` | Trivial today — Amoy only |
| Malicious admin | Fake `verifyKyc` | Trust the deployer; expected on a demo |

---

## Warnings for README / pitch

1. **Demo network:** Polygon Amoy. Test POL has no real-estate value.  
2. **Not a government product.** Placeholders are not live Bhulekh/UIDAI.  
3. **Not a licensed escrow / NBFC / marketplace** unless you obtain that separately.  
4. **Not audited.** Treat contracts as prototype.  
5. **Do not collect real Aadhaar** on this codebase as-is.  
6. **Do not deploy mainnet** until SIWE, timeouts, pinning, and legal review.

---

## What is actually in good shape for a prototype

- Modular contracts, roles, events  
- Reentrancy guards on fund movement  
- Devnet vs mainnet split + mainnet deploy gate  
- Hashes-not-PII KYC shape  
- Explicit legal-mapping tables  
- Buy/sell path covered by Hardhat tests  

Use those as the prototype story. Do **not** paper over F1–F3.
