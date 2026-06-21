# PropChain India — System Design

High-level design for a blockchain-based property management platform for India. The system acts as a **parallel trust layer** on top of existing government land registries and registered sale deeds — it does **not** replace legal title.

---

## Technology stack

| Layer | Technology | Version / notes |
|-------|------------|-----------------|
| **Blockchain** | Polygon (EVM-compatible) | Devnet: Amoy (`80002`), Mainnet: Polygon (`137`) |
| **Smart contracts** | Solidity | `0.8.24` |
| **Contract tooling** | Hardhat | Compile, test, deploy |
| **Contract libraries** | OpenZeppelin | Upgradeable proxies (UUPS), AccessControl |
| **Wallet** | MetaMask | Browser extension |
| **On-chain client** | ethers.js | v6 (frontend + backend) |
| **Backend runtime** | Node.js | ESM modules |
| **Backend framework** | Express.js | REST API |
| **Database** | PostgreSQL | 16 (via Docker) |
| **Document storage** | IPFS | `ipfs-http-client` (Infura or self-hosted gateway) |
| **Frontend framework** | Next.js | 14 (App Router) |
| **Frontend UI** | React | 18 |
| **Language** | TypeScript | Frontend; JavaScript backend/contracts scripts |
| **Validation** | Zod | Backend request schemas |
| **Security (HTTP)** | Helmet, CORS | Backend middleware |
| **Containerization** | Docker Compose | PostgreSQL local dev |
| **Scheduling** | Node cron script | Rent reminder job (`npm run cron:rent`) |

### Environment split

| Component | Devnet | Mainnet |
|-----------|--------|---------|
| Polygon network | Amoy testnet | Polygon mainnet |
| Config flag | `BLOCKCHAIN_ENV=devnet` | `BLOCKCHAIN_ENV=mainnet` |
| Deployments | `contracts/deployments/devnet/` | `contracts/deployments/mainnet/` |
| Frontend env | `NEXT_PUBLIC_BLOCKCHAIN_ENV=devnet` | `NEXT_PUBLIC_BLOCKCHAIN_ENV=mainnet` |

See [ENVIRONMENTS.md](./ENVIRONMENTS.md) for deployment workflow.

---

## System context

```mermaid
flowchart TB
    subgraph Users
        BUYER[Buyer]
        SELLER[Seller]
        TENANT[Tenant]
        ADMIN[Admin]
    end

    subgraph Client["Client tier"]
        FE[Next.js Frontend]
        MM[MetaMask]
    end

    subgraph App["Application tier"]
        API[Express Backend]
        DB[(PostgreSQL)]
        CRON[Rent Cron Job]
    end

    subgraph Trust["Trust tier"]
        IPFS[IPFS]
        POLY[Polygon Smart Contracts]
    end

    subgraph Legal["Legal tier (authoritative)"]
        GOV[Government APIs - placeholders]
        DEED[Registered sale deeds / land records]
    end

    BUYER & SELLER & TENANT & ADMIN --> FE
    FE <--> MM
    MM <--> POLY
    FE <--> API
    API <--> DB
    API <--> IPFS
    API <--> POLY
    CRON --> DB
    CRON --> POLY
    API -.-> GOV
    DB --- DEED
    IPFS -.->|document CID hash| POLY
```

---

## Logical architecture (modules)

```
propertyBlockchain/
├── contracts/     → On-chain state machines (Polygon)
├── backend/       → Off-chain API, DB, IPFS, indexing
├── frontend/      → User UI + MetaMask transactions
└── docs/          → System design, deployment, wireframes
```

| Module | Responsibility | README |
|--------|----------------|--------|
| **Contracts** | Property registry, escrow, ownership transfer, rentals, KYC hashes | [contracts/README.md](../contracts/README.md) |
| **Backend** | REST API, PostgreSQL, legal mapping, IPFS upload, chain bridge | [backend/README.md](../backend/README.md) |
| **Frontend** | Dashboard, wallet connect, tx signing, property views | [frontend/README.md](../frontend/README.md) |

---

## Data architecture

### Two-layer model

| Layer | Storage | Authority |
|-------|---------|-----------|
| **Legal** | PostgreSQL `legal_agreements`, government refs | **Authoritative** for title and compliance |
| **Trust** | Polygon contracts + IPFS hashes | **Supplementary** for workflow, escrow, audit |

### Key mappings

```
legal_agreements.survey_number          ↔  State land record (Bhulekh/Dharani)
legal_agreements.government_registration_number  ↔  Sub-registrar deed
properties.on_chain_property_id         ↔  PropertyRegistry.propertyId
documents.ipfs_cid                      ↔  PropertyRegistry.documentHash
users.wallet_address                    ↔  UserVerification + on-chain roles
```

---

## Core business flows (end-to-end)

### 1. User onboarding

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend
    participant DB as PostgreSQL
    participant SC as UserVerification

    U->>FE: Connect MetaMask
    FE->>API: POST /api/users/register
    API->>DB: Insert user + role
    U->>FE: Submit KYC (Aadhaar/PAN simulated)
    FE->>API: POST /api/users/kyc
    API->>DB: Store hashes only
  API->>DB: Queue government_api_queue
    FE->>SC: submitKyc(aadhaarHash, panHash)
    ADMIN->>SC: verifyKyc(wallet)
    API->>DB: kyc_status = verified
```

### 2. Property registration

```mermaid
sequenceDiagram
    participant A as Admin/Seller
    participant API as Backend
    participant IPFS as IPFS
    participant SC as PropertyRegistry
    participant DB as PostgreSQL

    A->>API: POST /api/properties + document
    API->>IPFS: Upload metadata + deed PDF
    API->>SC: mintProperty(owner, metadataURI, docHash, legalRef)
    SC-->>API: propertyId (on-chain)
    API->>DB: Insert properties + legal_agreements
```

### 3. Buy / sell with escrow

```mermaid
sequenceDiagram
    participant B as Buyer
    participant S as Seller
    participant OT as OwnershipTransfer
    participant E as EscrowPayment
    participant PR as PropertyRegistry

    B->>OT: initiatePurchase(dealId, propertyId, price)
    OT->>E: createEscrow
    B->>OT: depositPurchase (POL)
    OT->>E: deposit
    S->>OT: confirmTransfer
    OT->>PR: transferProperty(buyer)
    OT->>E: release → Seller
```

Off-chain: buyer/seller complete **sub-registrar registration**; backend stores deed in `legal_agreements`.

### 4. Rental agreement

```mermaid
sequenceDiagram
    participant O as Owner
    participant T as Tenant
    participant RA as RentalAgreement
    participant CRON as Backend Cron

    O->>RA: createAgreement(...)
    T->>RA: signAgreement
    T->>RA: payRent (monthly, on-chain)
    CRON->>RA: isRentDue (read)
    CRON->>DB: audit_logs rent reminder
```

---

## Smart contract interaction map

```mermaid
flowchart LR
    OT[OwnershipTransfer]
    PR[PropertyRegistry]
    EP[EscrowPayment]
    RA[RentalAgreement]
    UV[UserVerification]

    OT -->|TRANSFER_AGENT| PR
    OT -->|OPERATOR| EP
    RA -->|reads owner| PR
    UV -.->|independent| PR
```

---

## Security design

| Area | Approach |
|------|----------|
| **Reentrancy** | `nonReentrant` on all payable / external-call paths |
| **Access control** | OpenZeppelin `AccessControl` roles per contract |
| **Upgrades** | UUPS proxies; `DEFAULT_ADMIN_ROLE` only |
| **PII** | Aadhaar/PAN never on-chain — only `keccak256` hashes |
| **API auth** | Wallet address header (dev); production should use SIWE/JWT |
| **Mainnet guard** | `CONFIRM_MAINNET_DEPLOY=yes` required to deploy mainnet |
| **HTTP** | Helmet + CORS on backend |

---

## Scalability & production considerations

| Concern | Current (MVP) | Production path |
|---------|---------------|-----------------|
| Event indexing | Manual / API | The Graph subgraph |
| File storage | IPFS HTTP client | Pinata / dedicated pinning service |
| Auth | `x-wallet-address` header | Sign-In with Ethereum (SIWE) |
| Admin keys | Single deployer wallet | Gnosis Safe multisig |
| Upgrades | UUPS admin EOA | Timelock controller |
| Rent collection | On-chain `payRent` | Optional fiat + oracle (future) |
| Government APIs | `government_api_queue` stubs | State-specific adapters |

---

## Deployment topology (devnet)

```mermaid
flowchart LR
    DEV[Developer machine]
    AMOY[Polygon Amoy]
    PG[(PostgreSQL Docker)]
    IPFS_GW[IPFS Gateway]

    DEV -->|hardhat deploy| AMOY
    DEV -->|Express :4000| PG
    DEV -->|Next.js :3000| DEV
    DEV -->|MetaMask| AMOY
    DEV -->|upload| IPFS_GW
```

---

## Related documentation

| Document | Description |
|----------|-------------|
| [contracts/README.md](../contracts/README.md) | Smart contract modules and flows |
| [backend/README.md](../backend/README.md) | API routes, database, services |
| [frontend/README.md](../frontend/README.md) | Pages, wallet, contract loading |
| [ENVIRONMENTS.md](./ENVIRONMENTS.md) | Devnet vs mainnet |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Step-by-step deploy |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Original architecture notes |
| [WIREFRAMES.md](./WIREFRAMES.md) | UI screen layouts |
