# PropChain India — Blockchain Property Management System

Production-grade **parallel trust layer** for Indian real estate on **Polygon**. Use **devnet (Amoy)** for all testing; deploy to **mainnet** only after QA.

---

## Documentation map

| Document | Description |
|----------|-------------|
| **[System Design](docs/SYSTEM_DESIGN.md)** | Full stack, architecture diagrams, end-to-end flows |
| [Contracts module](contracts/README.md) | Smart contracts, roles, on-chain flows |
| [Backend module](backend/README.md) | REST API, PostgreSQL, IPFS, cron |
| [Frontend module](frontend/README.md) | Next.js pages, MetaMask, UI flows |
| [Docs index](docs/README.md) | All documentation links |
| [Environments](docs/ENVIRONMENTS.md) | Devnet vs mainnet |
| [Deployment](docs/DEPLOYMENT.md) | Deploy steps |

---

## Technology stack (summary)

| Layer | Stack |
|-------|--------|
| Blockchain | Polygon (Amoy devnet / mainnet) |
| Smart contracts | Solidity 0.8.24, Hardhat, OpenZeppelin UUPS |
| Backend | Node.js, Express, PostgreSQL, ethers.js, IPFS |
| Frontend | Next.js 14, React 18, TypeScript, MetaMask |
| Storage | PostgreSQL (off-chain), IPFS (documents), Polygon (state) |

Details: [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md)

---

## Environments

| Environment | Network | Chain ID | Deploy |
|-------------|---------|----------|--------|
| **Devnet** (default) | Polygon Amoy | 80002 | `npm run deploy:devnet` |
| **Mainnet** | Polygon | 137 | `CONFIRM_MAINNET_DEPLOY=yes npm run deploy:mainnet` |

Full guide: **[docs/ENVIRONMENTS.md](docs/ENVIRONMENTS.md)**

---

## Quick start (devnet)

```bash
docker compose up -d

# Contracts
cd contracts && cp .env.devnet.example .env && npm install
npm test && npm run deploy:devnet && npm run smoke:devnet && npm run sync:frontend:devnet

# Backend
cd ../backend && cp .env.devnet.example .env && npm install && npm run db:migrate && npm run dev

# Frontend
cd ../frontend && cp .env.devnet.example .env.local && npm install && npm run dev
```

Open http://localhost:3000 — MetaMask connects to **Polygon Amoy (devnet)**.

---

## Repository structure

```
propertyBlockchain/
├── contracts/          # Solidity + Hardhat (see contracts/README.md)
├── backend/            # Express API (see backend/README.md)
├── frontend/           # Next.js app (see frontend/README.md)
├── docs/               # System design & guides
└── docker-compose.yml  # PostgreSQL for local dev
```

---

## Legal disclaimer

This system **does not** replace:

- Sub-registrar registered sale deeds
- State land records (Bhulekh, Dharani, etc.)
- RERA or local tenancy registration where required

Blockchain entries are a **supplementary trust and workflow layer** for buyers, sellers, tenants, and auditors.

---

## License

MIT
