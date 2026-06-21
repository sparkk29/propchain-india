# Backend Module

REST API and off-chain services for PropChain India. Bridges the **frontend**, **PostgreSQL**, **IPFS**, and **Polygon smart contracts**.

Legal records and KYC details live here (off-chain). On-chain layer stores hashes and workflow state only.

---

## Stack

| Technology | Purpose |
|------------|---------|
| **Node.js** (ESM) | Runtime |
| **Express.js** | HTTP API |
| **PostgreSQL** | Primary database |
| **pg** | PostgreSQL driver |
| **ethers.js v6** | Blockchain reads/writes |
| **ipfs-http-client** | Document upload to IPFS |
| **Zod** | Request validation |
| **Helmet** | Security headers |
| **CORS** | Cross-origin for frontend |
| **Multer** | File upload handling |
| **dotenv** | Environment configuration |

---

## Directory structure

```
backend/
├── src/
│   ├── index.js              # Express app entry
│   ├── config/
│   │   └── blockchain.js     # devnet / mainnet config resolver
│   ├── db/
│   │   ├── schema.sql        # PostgreSQL schema
│   │   ├── migrate.js        # Run migrations
│   │   └── pool.js           # Connection pool
│   ├── middleware/
│   │   └── auth.js           # Wallet header + role checks
│   ├── routes/
│   │   ├── users.js          # Register, KYC
│   │   ├── properties.js     # CRUD + mint bridge
│   │   ├── deals.js          # Purchase deal tracking
│   │   ├── rentals.js        # Rental agreements
│   │   └── legal.js          # Off-chain legal deeds
│   ├── services/
│   │   ├── blockchain.js     # ethers contract instances
│   │   └── ipfs.js           # IPFS upload helpers
│   └── jobs/
│       └── rentReminder.js   # Cron: due rent notifications
├── .env.devnet.example
└── .env.mainnet.example
```

---

## Request flow (high level)

```mermaid
flowchart TB
    FE[Frontend / Client]
    API[Express Router]
    MW[Middleware]
    SVC[Services]
    DB[(PostgreSQL)]
    IPFS[IPFS]
    CHAIN[Polygon RPC]

    FE -->|HTTP + x-wallet-address| API
    API --> MW
    MW --> SVC
    SVC --> DB
    SVC --> IPFS
    SVC --> CHAIN
```

---

## API routes

Base URL: `http://localhost:4000` (default)

### Health

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Status + active `BLOCKCHAIN_ENV` + chainId |

### Users (`/api/users`)

| Method | Path | Auth | Flow |
|--------|------|------|------|
| `POST` | `/register` | Wallet header | Create/update user with role (`admin`, `buyer`, `seller`, `tenant`) |
| `POST` | `/kyc` | Wallet header | Validate Aadhaar/PAN (simulated), store **hashes**, queue UIDAI placeholder |
| `GET` | `/me` | Wallet header | Return current user profile |

**KYC flow:**

```mermaid
sequenceDiagram
    participant U as User
    participant API as POST /api/users/kyc
    participant DB as users table
    participant Q as government_api_queue

    U->>API: aadhaar + pan (body)
    API->>API: hashKyc() → ethers.id
    API->>DB: kyc_status = pending
    API->>Q: uidai_verify placeholder
    Note over U: Frontend also calls UserVerification.submitKyc on-chain
```

### Properties (`/api/properties`)

| Method | Path | Auth | Flow |
|--------|------|------|------|
| `GET` | `/` | Public | List all properties + legal refs |
| `GET` | `/:id` | Public | Property detail + legal agreements |
| `POST` | `/` | admin, seller | Upload doc → IPFS → optional `mintProperty` on-chain → save DB |

**Property registration flow:**

```mermaid
flowchart TD
    A[POST /api/properties] --> B[Upload file to IPFS]
    B --> C[Upload metadata JSON to IPFS]
    C --> D{Deployer key set?}
    D -->|Yes| E[PropertyRegistry.mintProperty]
    D -->|No| F[DB only]
    E --> G[Insert properties row]
    F --> G
    G --> H[Insert legal_agreements if survey/deed provided]
```

### Deals (`/api/deals`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/` | Record off-chain deal (requires `disclaimerAccepted: true`) |
| `PATCH` | `/:dealId/status` | Sync status after on-chain txs |
| `GET` | `/` | List purchase deals |

Pairs with on-chain `OwnershipTransfer` — frontend initiates txs; backend tracks metadata.

### Rentals (`/api/rentals`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/` | Create rental agreement record |
| `GET` | `/due` | List agreements with `next_rent_due_at <= now` |

### Legal (`/api/legal`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/` | Add off-chain legal agreement (sale deed, lease, etc.) |
| `GET` | `/property/:propertyId` | List legal records for property |

**This is the authoritative legal mapping layer** — links survey numbers, registration numbers, and IPFS deed documents to `properties.id` and optionally `on_chain_property_id`.

---

## Database schema

Run migrations:

```bash
npm run db:migrate
```

### Core tables

| Table | Purpose |
|-------|---------|
| `users` | Wallet, role, KYC status, hashed Aadhaar/PAN |
| `properties` | Off-chain property details + `on_chain_property_id` |
| `legal_agreements` | **Authoritative** deed/lease mapping |
| `purchase_deals` | Escrow deal tracking + disclaimer flag |
| `rental_agreements` | Lease terms + rent due dates |
| `documents` | IPFS document index |
| `audit_logs` | Action history |
| `government_api_queue` | Pending UIDAI / land record / IGRS integrations |

```mermaid
erDiagram
    users ||--o{ documents : uploads
    properties ||--o{ legal_agreements : has
    properties ||--o{ purchase_deals : involved_in
    properties ||--o{ rental_agreements : leased
    properties ||--o{ documents : contains
    legal_agreements ||--o| purchase_deals : references
```

---

## Blockchain integration

Configured via `BLOCKCHAIN_ENV`:

| Env | Contracts file | RPC |
|-----|----------------|-----|
| `devnet` | `contracts/deployments/devnet/latest.json` | `DEVNET_RPC_URL` |
| `mainnet` | `contracts/deployments/mainnet/latest.json` | `MAINNET_RPC_URL` |

`loadContracts()` on startup wires:
- `PropertyRegistry` — admin mint from API
- `UserVerification` — verify KYC
- `RentalAgreement` — `isRentDue` for cron

Requires `DEPLOYER_PRIVATE_KEY` for write operations.

---

## IPFS service

`src/services/ipfs.js`

- `uploadToIpfs(buffer, fileName)` — property documents
- `uploadJsonToIpfs(data)` — metadata JSON

Configure `IPFS_API_URL`, `IPFS_PROJECT_ID`, `IPFS_PROJECT_SECRET` (e.g. Infura IPFS).

---

## Cron job (rent reminders)

```bash
npm run cron:rent
```

**Flow:**

1. Query `rental_agreements` where status = `active` and rent is due
2. Optionally call `RentalAgreement.isRentDue` on-chain
3. Insert `audit_logs` entry as reminder
4. Production: extend to email/SMS/push

Schedule example: `0 9 1 * *` (1st of month, 9 AM).

---

## Environment setup

```bash
cp .env.devnet.example .env   # or .env.mainnet.example
npm install
npm run db:migrate
npm run dev                     # http://localhost:4000
```

| Variable | Description |
|----------|-------------|
| `BLOCKCHAIN_ENV` | `devnet` or `mainnet` |
| `DATABASE_URL` | PostgreSQL connection string |
| `DEPLOYER_PRIVATE_KEY` | Backend signer for on-chain writes |
| `CONTRACTS_PATH` | Override deployment JSON path |

---

## Authentication (current vs production)

**Current (dev):** `x-wallet-address` header — trust-based, for local testing only.

**Production recommendation:** Sign-In with Ethereum (SIWE) + JWT sessions.

---

## See also

- [System Design](../docs/SYSTEM_DESIGN.md)
- [Contracts README](../contracts/README.md)
- [Frontend README](../frontend/README.md)
