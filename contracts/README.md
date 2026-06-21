# Smart Contracts Module

On-chain **parallel trust layer** for PropChain India, deployed on **Polygon** (devnet: Amoy, mainnet: Polygon).

> **Legal note:** These contracts record ownership *intent* and escrow coordination. They do **not** confer legal title under Indian law. Registered sale deeds and government land records remain authoritative.

---

## Stack

| Tool | Purpose |
|------|---------|
| **Solidity** `0.8.24` | Contract language |
| **Hardhat** | Compile, test, deploy |
| **OpenZeppelin Upgradeable** | UUPS proxies, AccessControl |
| **ethers.js** | Deploy & test scripts |
| **@openzeppelin/hardhat-upgrades** | Proxy deployment |

---

## Directory structure

```
contracts/
├── contracts/
│   ├── PropertyRegistry.sol      # Mint & track property assets
│   ├── EscrowPayment.sol         # Lock/release purchase funds
│   ├── OwnershipTransfer.sol     # Buy/sell state machine
│   ├── RentalAgreement.sol       # Lease + rent payments
│   ├── UserVerification.sol      # KYC hashes + roles
│   ├── ReentrancyGuardUpgradeable.sol
│   └── interfaces/
├── config/networks.js            # devnet / mainnet definitions
├── scripts/
│   ├── deploy.js                 # Deploy all proxies + grant roles
│   ├── smoke-test-devnet.js      # Post-deploy verification
│   └── sync-frontend.js          # Copy addresses to frontend
├── test/                         # Hardhat tests
└── deployments/
    ├── devnet/latest.json
    └── mainnet/latest.json
```

---

## Contract modules

### 1. PropertyRegistry

**Purpose:** Register each property as a unique on-chain asset (not ERC-721, but similar concept).

| Function | Who | Description |
|----------|-----|-------------|
| `mintProperty` | `ADMIN_ROLE` | Create property with metadata URI, IPFS doc hash, legal reference string |
| `transferProperty` | `TRANSFER_AGENT_ROLE` | Change owner (only via OwnershipTransfer in production) |
| `updateDocumentHash` | Admin | Update IPFS hash after new documents |
| `getProperty` / `ownerOf` | Anyone | Read property state |

**Flow — mint property:**

```mermaid
stateDiagram-v2
    [*] --> Minted: admin mintProperty()
    Minted --> Minted: updateDocumentHash
    Minted --> Transferred: transferProperty (agent only)
    Transferred --> [*]
```

---

### 2. EscrowPayment

**Purpose:** Hold buyer's POL until sale conditions are met.

| Status | Meaning |
|--------|---------|
| `Active` | Awaiting full deposit |
| `Released` | Paid to seller |
| `Refunded` | Returned to buyer |

**Flow:**

```mermaid
sequenceDiagram
    participant OT as OwnershipTransfer
    participant E as EscrowPayment
    participant B as Buyer
    participant S as Seller

    OT->>E: createEscrow(dealId, buyer, seller, amount)
    B->>OT: depositPurchase + value
    OT->>E: deposit (operator)
    OT->>E: release → Seller
```

---

### 3. OwnershipTransfer

**Purpose:** Orchestrate buy/sell between PropertyRegistry and EscrowPayment.

| Step | Function | Actor |
|------|----------|-------|
| 1 | `initiatePurchase` | Buyer |
| 2 | `depositPurchase` | Buyer (sends POL) |
| 3 | `confirmTransfer` | Seller |
| — | `cancelPurchase` | Buyer / Seller / Admin |

**Deal states:** `Initiated` → `Deposited` → `Completed` (or `Cancelled`)

```mermaid
stateDiagram-v2
    [*] --> Initiated: buyer initiatePurchase
    Initiated --> Deposited: buyer depositPurchase
    Deposited --> Completed: seller confirmTransfer
    Initiated --> Cancelled: cancelPurchase
    Deposited --> Cancelled: cancelPurchase
    Completed --> [*]
```

---

### 4. RentalAgreement

**Purpose:** On-chain rental workflow with monthly rent.

| Step | Function | Actor |
|------|----------|-------|
| 1 | `createAgreement` | Property owner |
| 2 | `signAgreement` | Tenant |
| 3 | `payRent` | Tenant (payable, monthly period) |
| — | `terminateAgreement` | Owner / Tenant / Admin |
| — | `isRentDue` | View (used by backend cron) |

Rent period = 30 days (`PERIOD_SECONDS`). Backend cron calls `isRentDue` and logs reminders.

---

### 5. UserVerification

**Purpose:** Store KYC **hashes** and assign platform roles.

| Role | Capability |
|------|------------|
| `ADMIN_ROLE` | Verify/reject KYC, assign roles |
| `BUYER_ROLE` | Purchase properties |
| `SELLER_ROLE` | List / sell |
| `TENANT_ROLE` | Sign leases, pay rent |

**KYC flow:**

```mermaid
flowchart LR
    A[submitKyc] --> B[Pending]
    B --> C[verifyKyc - Admin]
    B --> D[rejectKyc - Admin]
    C --> E[Verified]
```

Emits `GovernmentApiIntegrationRequested` as placeholder for UIDAI/NSDL off-chain verification.

---

## Role wiring (post-deploy)

Deploy script automatically grants:

```
PropertyRegistry.TRANSFER_AGENT_ROLE  →  OwnershipTransfer
EscrowPayment.OPERATOR_ROLE             →  OwnershipTransfer
```

---

## Commands

```bash
npm install
npm run compile
npm test

# Devnet (test first)
cp .env.devnet.example .env
npm run deploy:devnet
npm run smoke:devnet
npm run sync:frontend:devnet

# Mainnet (after QA)
CONFIRM_MAINNET_DEPLOY=yes npm run deploy:mainnet
```

---

## Upgrade pattern

All core contracts use **UUPS** (Universal Upgradeable Proxy Standard):

- Logic contract deployed behind ERC1967 proxy
- `_authorizeUpgrade` restricted to `DEFAULT_ADMIN_ROLE`
- Production: use multisig + timelock as admin

---

## Testing

```bash
npm test
```

Covers:
- Full purchase flow (mint → initiate → deposit → confirm → new owner)
- KYC submit + admin verify

---

## See also

- [System Design](../docs/SYSTEM_DESIGN.md)
- [Environments](../docs/ENVIRONMENTS.md)
- [Backend README](../backend/README.md) — API that calls these contracts
