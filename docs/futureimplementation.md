# Future implementation

Work **explicitly deferred** after the MVP defined in [discussion.md](./discussion.md). Do not pull these into the Amoy demo unless the MVP checklist already passes.

---

## P0 — before any mainnet or real users

| Item | Why | Sketch |
|------|-----|--------|
| Sign-In with Ethereum (SIWE) + session JWT | `x-wallet-address` can be spoofed | Verify `personal_sign` / EIP-4361; drop header-only auth |
| Rate limiting, audit logging on every mutation | Abuse of mint/KYC APIs | Express limiter + structured logs |
| Hard KYC gate on purchase and rental | Soft warn is demo-only | Require `isVerified` on-chain in OwnershipTransfer / RentalAgreement |
| Escrow timeout + auto-refund | Seller can sit on deposited funds | `deadline` in Deal; anyone can `timeoutRefund` after T |
| Dispute / abort with evidence CID | 2-party handshake is insufficient | Optional admin freeze; IPFS evidence |
| Production IPFS pinning (Pinata / Filebase) | Unpinned CIDs vanish | Dual-write + pin check job |
| Separate DB per env + backup | Dev/prod mix-ups | `property_blockchain_devnet` vs `_mainnet` already named; automate |
| Admin UI to verify KYC and mint | Today admin is contract/API-heavy | Forms on `/admin` |

---

## P1 — product completeness

| Item | Notes |
|------|--------|
| Property listing **price** set by seller (not buyer-proposed) | `listForSale` / accept offer |
| Full rental create/sign UI (not docs-only) | Match buy-sell completeness |
| Event indexer (The Graph or custom worker) | Sync owner, deals, rent paid → PostgreSQL |
| Document types + verification flag workflow | Sale deed vs tax receipt vs PAN of parties |
| Notifications | Email / WhatsApp when rent due or deal deposited |
| Role-aware nav | Hide admin/mint if wallet belongs to tenant |
| Multi-file documents per property | `documents` table is ready; wire UI |
| Off-chain INR display with on-chain POL amount | FX is informational only unless you add a payments license |

---

## P2 — India / legal integrations

Keep `government_api_queue`; implement adapters **one state at a time**.

| Adapter | Purpose |
|---------|---------|
| UIDAI / e-KYC (regulated partner) | Real Aadhaar; still **hash on-chain only** |
| NSDL / PAN | Name-PAN match |
| State land records (Bhulekh, Dharani, Jamabandi, …) | Survey / Khata lookup |
| IGRS / sub-registrar | Sale deed registration status |
| RERA listing (where applicable) | Project registration number on metadata |
| Model Tenancy Act / rent authority | Lease registration helper, not on-chain title |

Also: lawyer-reviewed **terms of use**, DPDP retention/erasure, and a written “blockchain ≠ title” clause in every deal PDF.

---

## P3 — payments & rent automation

| Item | Constraint |
|------|------------|
| Recurring rent without clicking MetaMask | Account abstraction (ERC-4337), or off-chain mandate + settle in POL |
| INR escrow / UPI | Payment aggregator / escrow licensing — legal, not a weekend feature |
| Stablecoin (USDC/INR-peg) instead of POL | Reduces FX noise; still not legal tender for land |

---

## P4 — chain & ops

| Item | Notes |
|------|--------|
| Mainnet Polygon deploy | Only after P0 + legal |
| Gnosis Safe + timelock as `DEFAULT_ADMIN_ROLE` | No EOA super-admin |
| Formal verification / third-party audit | Before mainnet escrow |
| Upgrade playbook | UUPS already in contracts; document storage layout rules |
| Monitoring | Polygonscan alerts, RPC failover, failed-tx dashboard |
| Subgraph + public read API | Explorers for auditors |

---

## P5 — product expansion (not this repo’s MVP)

- Fractional ownership / tokens  
- Mortgage / lien registry  
- Builder–buyer milestone escrow  
- Marketplace browse/filter/map  
- Mobile app  
- Cross-chain (unnecessary while India ops are Polygon-only)

---

## Suggested order after MVP ship

1. SIWE + cannot spoof API as another wallet  
2. Escrow deadline / refund  
3. Admin + rental UI parity  
4. Pinning + indexer  
5. One government lookup (even sandbox)  
6. Audit → mainnet (still as trust layer, not title)

Each item should land with a row in [flaw.md](./flaw.md) marked **mitigated**.
