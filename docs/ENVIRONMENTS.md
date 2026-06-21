# Environments — Devnet vs Mainnet

PropChain uses **two isolated blockchain environments**. Always complete full testing on **devnet** before touching mainnet.

| | **Devnet** | **Mainnet** |
|---|------------|-------------|
| Network | Polygon Amoy | Polygon |
| Chain ID | `80002` | `137` |
| Purpose | Development & QA | Production |
| Faucet | [polygon.technology/faucet](https://faucet.polygon.technology/) | Real POL required |
| Deploy command | `npm run deploy:devnet` | `CONFIRM_MAINNET_DEPLOY=yes npm run deploy:mainnet` |

## Devnet-first workflow (recommended)

### 1. Contracts

```bash
cd contracts
cp .env.devnet.example .env
# Add DEPLOYER_PRIVATE_KEY for a dev-only wallet

npm run compile
npm test
npm run deploy:devnet
npm run smoke:devnet          # on-chain smoke test
npm run sync:frontend:devnet  # copy addresses to frontend
```

Deployments saved to:
- `contracts/deployments/devnet/latest.json`
- `contracts/deployments/addresses-80002.json`

### 2. Backend (devnet)

```bash
cd backend
cp .env.devnet.example .env
npm run db:migrate
npm run dev
```

Verify: `curl http://localhost:4000/health` → `"environment": "devnet"`

### 3. Frontend (devnet)

```bash
cd frontend
cp .env.devnet.example .env.local
npm run dev
```

MetaMask will prompt for **Polygon Amoy (chain 80002)**.

### 4. End-to-end test checklist

- [ ] Connect MetaMask on Amoy
- [ ] Register user via API
- [ ] Submit KYC (simulated)
- [ ] Mint property (admin/seller)
- [ ] Initiate purchase → deposit → seller confirm
- [ ] Create rental agreement + pay rent
- [ ] Confirm IPFS document links work

---

## Mainnet deployment (after devnet sign-off)

**Use a separate deployer wallet** from devnet.

```bash
cd contracts
cp .env.mainnet.example .env
# Fund wallet with real POL on Polygon mainnet

CONFIRM_MAINNET_DEPLOY=yes npm run deploy:mainnet
npm run sync:frontend:mainnet
```

```bash
cd backend
cp .env.mainnet.example .env
# Use separate production DATABASE_URL
npm run dev
```

```bash
cd frontend
cp .env.mainnet.example .env.local
npm run build && npm start
```

Mainnet deploy is **blocked by default** unless `CONFIRM_MAINNET_DEPLOY=yes` is set.

---

## Environment variables reference

### Contracts (`contracts/.env`)

| Variable | Devnet | Mainnet |
|----------|--------|---------|
| `DEPLOYER_PRIVATE_KEY` | Dev wallet | Production wallet |
| `DEVNET_RPC_URL` | Amoy RPC | — |
| `MAINNET_RPC_URL` | — | Polygon RPC |
| `CONFIRM_MAINNET_DEPLOY` | — | Must be `yes` |

### Backend (`backend/.env`)

| Variable | Devnet | Mainnet |
|----------|--------|---------|
| `BLOCKCHAIN_ENV` | `devnet` | `mainnet` |
| `CONTRACTS_PATH` | `../contracts/deployments/devnet/latest.json` | `../contracts/deployments/mainnet/latest.json` |
| `DATABASE_URL` | `property_blockchain_devnet` | `property_blockchain_mainnet` |

### Frontend (`frontend/.env.local`)

| Variable | Devnet | Mainnet |
|----------|--------|---------|
| `NEXT_PUBLIC_BLOCKCHAIN_ENV` | `devnet` | `mainnet` |

Contract addresses are auto-loaded from `frontend/public/contracts/{env}.json` after sync.

---

## Local Hardhat (optional, no Amoy needed)

```bash
cd contracts
npm run node                    # terminal 1
npm run deploy:local            # terminal 2
```

Uses `deployments/local/latest.json` — useful for unit integration without testnet POL.
