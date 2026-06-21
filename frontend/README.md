# Frontend Module

Web application for PropChain India. Users connect **MetaMask**, interact with **Polygon** smart contracts, and call the **Express backend** for off-chain data and legal records.

---

## Stack

| Technology | Purpose |
|------------|---------|
| **Next.js 14** | React framework (App Router) |
| **React 18** | UI components |
| **TypeScript** | Type safety |
| **ethers.js v6** | Contract interaction + MetaMask |
| **CSS** | Global styles (`globals.css`) — no UI library (lightweight MVP) |

---

## Directory structure

```
frontend/
├── public/
│   └── contracts/
│       ├── devnet.json          # Synced after deploy (gitignored)
│       └── devnet.example.json
├── src/
│   ├── app/                     # Next.js pages (App Router)
│   │   ├── page.tsx             # Dashboard
│   │   ├── properties/          # Property listing
│   │   ├── buy-sell/            # Escrow purchase flow
│   │   ├── rentals/             # Rental guide
│   │   ├── kyc/                 # KYC form
│   │   ├── legal/               # Legal mapping info
│   │   ├── admin/               # Admin overview
│   │   ├── layout.tsx
│   │   ├── providers.tsx        # Layout + wallet wrapper
│   │   └── globals.css
│   ├── components/
│   │   ├── Layout.tsx           # Nav + disclaimer banner
│   │   └── PropertyCard.tsx
│   ├── hooks/
│   │   └── useWallet.ts         # MetaMask connect + network switch
│   ├── lib/
│   │   ├── api.ts               # Backend HTTP client
│   │   └── contracts.ts         # ABIs + deployment loader
│   └── config/
│       └── networks.ts          # devnet / mainnet chain config
└── .env.devnet.example
```

---

## Environment configuration

```bash
cp .env.devnet.example .env.local
```

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend base URL (default `http://localhost:4000`) |
| `NEXT_PUBLIC_BLOCKCHAIN_ENV` | `devnet` (default) or `mainnet` |

Contract addresses load automatically from `public/contracts/{env}.json` after:

```bash
cd ../contracts && npm run sync:frontend:devnet
```

Optional overrides: `NEXT_PUBLIC_PROPERTY_REGISTRY`, etc.

---

## Page map & user flows

```mermaid
flowchart TB
    subgraph Pages
        D[Dashboard /]
        P[Properties]
        BS[Buy / Sell]
        R[Rentals]
        K[KYC]
        L[Legal]
        A[Admin]
    end

    D --> P & BS & R & K
    MM[MetaMask] --> BS & K
    API[Backend API] --> P & K
```

### `/` — Dashboard

- Entry point with links to all modules
- Legal disclaimer (always visible)
- UI wireframe preview

### `/properties` — Property listing

**Flow:**

1. `GET /api/properties` on load
2. Render `PropertyCard` grid
3. Minting done via API (admin/seller) — not full form in UI yet

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Properties Page
    participant API as Backend

    U->>FE: Open /properties
    FE->>API: GET /api/properties
    API-->>FE: properties[]
    FE->>U: Display cards + IPFS links
```

### `/buy-sell` — Escrow purchase

**On-chain flow (MetaMask):**

| Step | Contract call | User |
|------|---------------|------|
| 1 | `OwnershipTransfer.initiatePurchase` | Buyer |
| 2 | `OwnershipTransfer.depositPurchase` + POL | Buyer |
| 3 | `OwnershipTransfer.confirmTransfer` | Seller |

```mermaid
sequenceDiagram
    participant B as Buyer
    participant FE as Buy/Sell Page
    participant OT as OwnershipTransfer

    B->>FE: Initiate Purchase
    FE->>OT: initiatePurchase(dealId, propertyId, price)
    B->>FE: Deposit
    FE->>OT: depositPurchase + value
    Note over B: Seller uses same dealId
    FE->>OT: confirmTransfer (seller wallet)
```

Requires `loadDeployment()` for contract addresses.

### `/rentals` — Rental agreements

Informational steps for:
1. Owner creates agreement on-chain
2. Tenant signs
3. Monthly `payRent()`
4. Backend cron reminders

### `/kyc` — KYC verification

**Dual write flow:**

```mermaid
sequenceDiagram
    participant U as User
    participant FE as KYC Page
    participant API as Backend
    participant SC as UserVerification

    U->>FE: Submit form
    FE->>API: POST /api/users/kyc
    FE->>SC: submitKyc(hash, hash)
    Note over U: Admin verifies off-chain + on-chain
```

### `/legal` — Legal records

Explains off-chain ↔ on-chain mapping (no txs). Points users to authoritative `legal_agreements` data.

### `/admin` — Admin panel

Overview of admin capabilities (KYC verify, mint, role assign). Full admin UI can be extended here.

---

## Wallet integration (`useWallet`)

```mermaid
flowchart TD
    A[User clicks Connect] --> B[eth_requestAccounts]
    B --> C{Correct chain?}
    C -->|No| D[wallet_switchEthereumChain]
    D --> E{Chain exists in MetaMask?}
    E -->|No| F[wallet_addEthereumChain]
    C -->|Yes| G[Ready]
    F --> G
```

Network config from `src/config/networks.ts`:

| Env | Chain | ID |
|-----|-------|-----|
| devnet | Polygon Amoy | 80002 |
| mainnet | Polygon | 137 |

---

## Contract loading (`lib/contracts.ts`)

1. Try `fetch('/contracts/devnet.json')` (or mainnet)
2. Fall back to `NEXT_PUBLIC_*` env vars
3. Cache in memory for session

Used by buy-sell and KYC pages for transaction signing.

---

## API client (`lib/api.ts`)

All authenticated requests send:

```
x-wallet-address: <connected wallet>
```

Example:

```typescript
await api("/api/users/register", {
  method: "POST",
  wallet: address,
  body: JSON.stringify({ role: "buyer", fullName: "..." }),
});
```

---

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # Production build
npm run start    # Serve production build
```

**Prerequisites:**
- Backend running on `NEXT_PUBLIC_API_URL`
- Contracts deployed + `sync:frontend:devnet` completed
- MetaMask on correct network

---

## UI conventions

- Dark theme (`globals.css` CSS variables)
- Persistent legal disclaimer banner in `Layout`
- Environment badge in header (Devnet / Mainnet)
- Step indicators on buy-sell and rentals pages

Wireframes: [docs/WIREFRAMES.md](../docs/WIREFRAMES.md)

---

## See also

- [System Design](../docs/SYSTEM_DESIGN.md)
- [Backend README](../backend/README.md)
- [Contracts README](../contracts/README.md)
