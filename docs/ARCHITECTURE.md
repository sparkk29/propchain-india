# Architecture — PropChain India

> For the full technology stack, module breakdown, and detailed flows, see **[SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)**.  
> Module-specific docs: [contracts/README.md](../contracts/README.md) · [backend/README.md](../backend/README.md) · [frontend/README.md](../frontend/README.md)

## Design principle: parallel trust layer

```mermaid
flowchart TB
    subgraph Legal["Legal layer (authoritative)"]
        GR[Government land registry APIs]
        SR[Sub-registrar sale deed]
        LA[(legal_agreements PostgreSQL)]
    end

    subgraph Trust["Parallel trust layer"]
        BC[Polygon smart contracts]
        IPFS[IPFS document storage]
        API[Express backend]
    end

    subgraph Users
        MM[MetaMask wallet]
        UI[Next.js frontend]
    end

    UI --> MM
    UI --> API
    MM --> BC
    API --> BC
    API --> IPFS
    API --> LA
    LA -.->|survey / registration mapping| BC
    GR -.->|placeholder queue| API
```

| Layer | Responsibility |
|-------|----------------|
| **Legal (off-chain)** | Sale deeds, survey numbers, registration numbers — source of title |
| **Trust (on-chain)** | Escrow, ownership intent, rent payments, document hash anchors |
| **Documents (IPFS)** | Full PDFs/metadata; only CIDs/hashes on-chain |
| **Backend** | KYC simulation, cron rent reminders, API gateway, gov API queue |

## Smart contract modules

| Contract | Purpose |
|----------|---------|
| **PropertyRegistry** | Mint unique property assets; owner, metadata URI, document hash, legal reference string |
| **EscrowPayment** | Lock buyer funds until seller confirms |
| **OwnershipTransfer** | Buy/sell state machine linking registry + escrow |
| **RentalAgreement** | Lease terms, tenant signature, `payRent()` |
| **UserVerification** | KYC status + roles (ADMIN, BUYER, SELLER, TENANT) |

All use **OpenZeppelin UUPS** upgradeable pattern, `AccessControl`, and `ReentrancyGuard` where funds move.

## Buy/sell sequence

```mermaid
sequenceDiagram
    participant B as Buyer
    participant OT as OwnershipTransfer
    participant E as EscrowPayment
    participant PR as PropertyRegistry
    participant S as Seller

    B->>OT: initiatePurchase(dealId, propertyId, price)
    OT->>E: createEscrow
    B->>OT: depositPurchase (payable)
    S->>OT: confirmTransfer
    OT->>PR: transferProperty
    OT->>E: release
```

## Security controls

- Reentrancy guards on payable functions
- Role-based access (`ADMIN`, `TRANSFER_AGENT`, `OPERATOR`)
- Input validation (`require` on zero addresses, amounts, states)
- Events for all state transitions (indexable by subgraph)

## Government API placeholders

`government_api_queue` table stores pending requests:

- `uidai_verify` — Aadhaar authentication
- `land_record_lookup` — state Bhulekh/Dharani
- `registration_status` — IGRS / sub-registrar

Production workers poll this queue and write results back without storing PII on-chain.
