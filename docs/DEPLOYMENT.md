# Deployment Guide

## Quick path: devnet first

See **[ENVIRONMENTS.md](./ENVIRONMENTS.md)** for the full devnet vs mainnet split.

```bash
# 1. Devnet contracts
cd contracts && cp .env.devnet.example .env
npm install && npm test && npm run deploy:devnet && npm run smoke:devnet && npm run sync:frontend:devnet

# 2. Backend
cd ../backend && cp .env.devnet.example .env && npm install && npm run db:migrate && npm run dev

# 3. Frontend
cd ../frontend && cp .env.devnet.example .env.local && npm install && npm run dev
```

---

## Devnet (Polygon Amoy) — testing

| Field | Value |
|-------|-------|
| Hardhat network | `devnet` |
| Chain ID | `80002` |
| RPC | `https://rpc-amoy.polygon.technology` |
| Faucet | https://faucet.polygon.technology/ |
| Explorer | https://amoy.polygonscan.com |

```bash
cd contracts
npm run deploy:devnet
npm run smoke:devnet
npm run sync:frontend:devnet
```

Output: `contracts/deployments/devnet/latest.json`

---

## Mainnet (Polygon) — production

| Field | Value |
|-------|-------|
| Hardhat network | `mainnet` |
| Chain ID | `137` |
| RPC | `https://polygon-rpc.com` |
| Explorer | https://polygonscan.com |

**Guard:** mainnet deploy requires explicit confirmation:

```bash
CONFIRM_MAINNET_DEPLOY=yes npm run deploy:mainnet
npm run sync:frontend:mainnet
```

Output: `contracts/deployments/mainnet/latest.json`

---

## Post-deploy (both environments)

Role grants are automated:
- `PropertyRegistry.TRANSFER_AGENT_ROLE` → `OwnershipTransfer`
- `EscrowPayment.OPERATOR_ROLE` → `OwnershipTransfer`

### Verify on Polygonscan (optional)

```bash
npx hardhat verify --network devnet <IMPLEMENTATION_ADDRESS>
npx hardhat verify --network mainnet <IMPLEMENTATION_ADDRESS>
```

---

## Production checklist (mainnet only)

- [ ] Full devnet QA sign-off
- [ ] Separate mainnet deployer wallet (multisig recommended)
- [ ] Timelock on UUPS upgrades
- [ ] Separate production database
- [ ] KMS/HSM for backend signer
- [ ] DPDP compliance for KYC data (off-chain only)
