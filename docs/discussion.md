# MVP Decisions

This document records **locked decisions** for the first shippable MVP. Anything not listed here is either deferred ([futureimplementation.md](./futureimplementation.md)) or explicitly out of scope.

Related: [flow.md](./flow.md) · [flaw.md](./flaw.md) · [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)

---

## Product thesis (MVP)

Build a **demo-ready parallel trust layer** for Indian property:

- Buyers, sellers, and tenants can complete a **happy-path** on **Polygon Amoy (devnet)**.
- On-chain records coordinate **identity hashes, property IDs, escrow, and rent payments**.
- **Legal title stays off-chain** (sale deed / land records). The product never claims blockchain = ownership.

**Success metric:** A reviewer can, in one sitting:

1. Connect MetaMask on Amoy  
2. Register + simulate KYC  
3. Mint a property with a document hash  
4. Complete buy/sell via escrow  
5. Create a rental, sign it, and pay one rent period  
6. See the legal disclaimer and an off-chain legal-mapping record  

---

## Locked decisions

### 1. Environment

| Decision | Choice | Why |
|----------|--------|-----|
| Target network | **Devnet only (Polygon Amoy, 80002)** | Test POL is free; no real funds or licensing risk |
| Mainnet | **Blocked** until QA + legal review | `CONFIRM_MAINNET_DEPLOY=yes` stays as a hard gate |
| Local Hardhat | Optional for contract tests | Not the primary demo path |

### 2. What a “property” is

| Decision | Choice | Why |
|----------|--------|-----|
| Asset model | **Unique integer property ID**, not a public NFT marketplace | Simpler, no OpenSea/RERA confusion |
| Metadata | Location, size, type, IPFS URI | Enough for a listing card |
| Document integrity | **IPFS CID stored on-chain** | Proves document bytes without putting PDFs on-chain |
| Legal title | **Off-chain `legal_agreements` row** | Survey / registration numbers stay the source of title |

### 3. Roles (MVP)

Keep four roles. All users authenticate by **wallet address**.

| Role | Can do in MVP |
|------|----------------|
| **Admin** | Verify KYC, mint property, assign roles, terminate rental |
| **Seller** | Mint (via API), confirm sale, create rental as owner |
| **Buyer** | Initiate purchase, deposit escrow |
| **Tenant** | Sign lease, pay rent |

**Decision:** First seller/admin is the **deployer wallet**. Demo users are extra MetaMask accounts.

### 4. KYC

| Decision | Choice | Why |
|----------|--------|-----|
| Documents | **Simulated Aadhaar (12 digits) + PAN format** | Proof of flow without UIDAI access |
| On-chain storage | **Hashes only** (`keccak256`) | DPDP / PII: never store Aadhaar/PAN on-chain |
| Verification | **Admin click** (on-chain `verifyKyc` + DB status) | No government API in MVP |
| Gate trades on KYC? | **Soft gate** — warn if unverified; do not hard-block txs | Faster demos; hard-block is a later hardening |

### 5. Buy / sell

| Decision | Choice | Why |
|----------|--------|-----|
| Currency | **POL on Amoy only** | Native escrow, no INR rails or payment-aggregator license |
| Price | Buyer proposes wei amount at `initiatePurchase` | MVP has no listing price oracle |
| Release rule | **Seller `confirmTransfer`** after full deposit | Simple 2-party handshake |
| Refund | `cancelPurchase` by buyer, seller, or admin | Needed if seller never confirms |
| Dispute / timeout | **Out of scope** | No arbitrator, no auto-refund timer |
| Disclaimer | **Must tick** before recording deal off-chain | Legal positioning |

### 6. Rentals

| Decision | Choice | Why |
|----------|--------|-----|
| “Auto rent” | **Cron reminder + tenant `payRent()`** | True auto-debit needs custody or recurring approvals — not MVP |
| Period | **30 days on-chain**; DB `next_rent_due_at` for reminders | Good enough for demo |
| Fiat rent | **Out of scope** | INR collection is a payments product |

### 7. Documents & IPFS

| Decision | Choice | Why |
|----------|--------|-----|
| Storage | IPFS when credentials exist | Document content stays off-chain |
| Fallback | **Allow CID string / skip upload** if Infura keys missing | Demo must run without paid IPFS |
| Verification | Store CID + show gateway link | No OCR / lawyer review in MVP |

### 8. Auth & API

| Decision | Choice | Why |
|----------|--------|-----|
| Auth | `x-wallet-address` header | Fastest path; **not production-safe** (see [flaw.md](./flaw.md)) |
| Backend writes to chain | Optional: deployer key for admin mint from API | UI can also mint later; MVP allows either |
| Sessions / SIWE | Deferred | See futureimplementation |

### 9. Frontend MVP screens

**Must work (happy path):** Connect wallet, KYC submit, property list, buy/sell txs, rental pay, legal disclaimer.

**Can stay thin:** Admin page (call contracts / document steps), legal page (explain mapping), rental *create* can be contract + API without a polished form if documented.

### 10. Stack freeze (do not change for MVP)

- Polygon + Solidity 0.8.24 + Hardhat + OpenZeppelin UUPS  
- Express + PostgreSQL + Next.js 14 + MetaMask + ethers v6  

No extra chains, no Graph, no Redis, no message bus in MVP.

---

## Explicitly cut from MVP

| Cut | Reason |
|-----|--------|
| Polygon mainnet | Real POL, legal/licensing exposure |
| UIDAI / PAN verification APIs | Access + compliance |
| Bhulekh / Dharani / IGRS live lookup | Per-state adapters; keep queue placeholders |
| INR / UPI / bank escrow | RBI / PA license territory |
| NFT marketplace, royalties, fractionalization | Different product |
| Recurring wallet pull for rent | Needs account abstraction or off-chain billing |
| SIWE, JWT, rate limits, KMS | Production hardening |
| Multisig / timelock admin | Ops complexity |
| Dispute resolution, timeouts, oracles | Product + legal design |
| Mobile app, WhatsApp, SMS | Channel expansion |

---

## Demo script (acceptance)

1. Fund two Amoy wallets (admin/seller + buyer/tenant).  
2. `npm test` → `deploy:devnet` → `smoke:devnet` → `sync:frontend:devnet`.  
3. Backend migrate + `GET /health` shows `environment: devnet`.  
4. Frontend Connect → register seller → KYC → mint property.  
5. Second wallet buys via escrow; seller confirms; owner updates.  
6. Owner creates rental; tenant signs + `payRent`; cron logs reminder.  
7. Legal table has survey/deed placeholder; UI banner visible throughout.

If all seven pass, **MVP is done**. Everything else is [futureimplementation.md](./futureimplementation.md).
