# PropChain MVP

Shippable **first version** of PropChain India: a **parallel trust layer** for property workflow on **Polygon Amoy**. It records identity hashes, property IDs, escrow, and rent — it **does not** replace a registered sale deed or state land records.

Use this file as the **MVP entry point**. Deeper design stays in [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md).

---

## Read in this order

| Doc | What you get |
|-----|----------------|
| **This file** | Scope, stack, how to run |
| [discussion.md](./discussion.md) | Locked MVP decisions (what we included and cut) |
| [flow.md](./flow.md) | Step-by-step user and contract flows |
| [flaw.md](./flaw.md) | Threats, legal warnings, known holes |
| [futureimplementation.md](./futureimplementation.md) | What comes after MVP |

Module code: [contracts](../contracts/README.md) · [backend](../backend/README.md) · [frontend](../frontend/README.md)

---

## MVP in one paragraph

An admin/seller **mints** a property (metadata + IPFS document hash) on Amoy. A buyer **locks POL in escrow**, the seller **confirms**, and the on-chain owner updates. An owner can **open a rental**; the tenant **signs** and **pays rent** in POL. KYC is **simulated Aadhaar/PAN hashes** verified by admin. PostgreSQL stores **legal mapping** (survey/deed placeholders). Government APIs are **queued stubs**. Frontend is Next.js + MetaMask.

---

## Stack (frozen for MVP)

| Layer | Choice |
|-------|--------|
| Chain | Polygon **Amoy** (80002) — not mainnet |
| Contracts | Solidity 0.8.24, Hardhat, OpenZeppelin UUPS |
| Wallet | MetaMask |
| API | Node.js, Express, Zod, Helmet |
| DB | PostgreSQL 16 |
| Files | IPFS (optional; CID string fallback) |
| UI | Next.js 14, React 18, TypeScript |

---

## In vs out

**In:** Wallet connect, four roles, hash KYC, mint property, POL escrow buy/sell, rental sign + pay + cron **reminder**, legal disclaimer, off-chain deed mapping table, Amoy deploy scripts.

**Out:** Mainnet, real UIDAI/land-record APIs, INR/UPI, NFT marketplace, SIWE, escrow timeout, audited contracts, auto-debit rent. Details in discussion + futureimplementation.

---

## Run (devnet)

```bash
docker compose up -d

cd contracts && cp .env.devnet.example .env
# set DEPLOYER_PRIVATE_KEY (Amoy test wallet)
npm install && npm test && npm run deploy:devnet && npm run smoke:devnet && npm run sync:frontend:devnet

cd ../backend && cp .env.devnet.example .env && npm install && npm run db:migrate && npm run dev

cd ../frontend && cp .env.devnet.example .env.local && npm install && npm run dev
```

Open http://localhost:3000 → MetaMask on **Amoy**. Faucet: https://faucet.polygon.technology/

Done when the seven steps in [discussion.md](./discussion.md#demo-script-acceptance) pass.

---

## Warnings (read [flaw.md](./flaw.md))

- On-chain owner ≠ legal owner.  
- Backend trusts `x-wallet-address` (demo only).  
- Do not enter real Aadhaar.  
- Do not put real POL on mainnet without audit + legal review.  
- IPFS hash ≠ authentic government deed.

---

## Repo layout (MVP)

```
contracts/     on-chain modules
backend/       API, Postgres, IPFS, rent cron
frontend/      UI + MetaMask
docs/          this MVP pack + system design
```

---

## Full documentation index

### Architecture & ops

| Document | Audience | Description |
|----------|----------|-------------|
| [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md) | Architects | Full stack, diagrams, security |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Architects | Original architecture overview |
| [ENVIRONMENTS.md](./ENVIRONMENTS.md) | DevOps | Devnet vs mainnet |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | DevOps | Deploy steps |
| [WIREFRAMES.md](./WIREFRAMES.md) | Product | UI screen layouts |

### Module READMEs

| Module | README |
|--------|--------|
| Smart contracts | [contracts/README.md](../contracts/README.md) |
| Backend | [backend/README.md](../backend/README.md) |
| Frontend | [frontend/README.md](../frontend/README.md) |

Root [README.md](../README.md) — repo quick start and legal disclaimer.
