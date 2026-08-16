# MVP Flows

End-to-end flows as **implemented for the MVP** (Polygon Amoy). Legal title always stays off-chain.

Decisions: [discussion.md](./discussion.md) · Threats: [flaw.md](./flaw.md)

---

## Actors

| Actor | Wallet | Typical second hat |
|-------|--------|---------------------|
| Admin | Deployer | Also seller for first mint |
| Seller | Property owner | |
| Buyer | Counterparty | |
| Tenant | Lessee | May be a third wallet |

---

## 0. Start the stack

```mermaid
flowchart LR
    A[docker compose up -d] --> B[contracts: test + deploy:devnet]
    B --> C[sync:frontend:devnet]
    C --> D[backend migrate + grep dev]
    D --> E[frontend npm run dev]
    E --> F[MetaMask → Polygon Amoy]
```

---

## 1. Connect wallet

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Next.js
    participant MM as MetaMask
    participant API as Express

    U->>FE: Connect MetaMask
    FE->>MM: eth_requestAccounts
    alt Wrong chain
        FE->>MM: switch / add Amoy 80002
    end
    U->>FE: Register (role + name)
    FE->>API: POST /api/users/register
    Note over API: Header x-wallet-address
```

---

## 2. KYC (simulated)

```mermaid
sequenceDiagram
    actor U as User
    actor AD as Admin
    participant FE as Frontend
    participant API as Backend
    participant DB as PostgreSQL
    participant UV as UserVerification

    U->>FE: Aadhaar + PAN (test values)
    FE->>API: POST /api/users/kyc
    API->>DB: hashes only, status pending
    API->>DB: government_api_queue uidai_verify (placeholder)
    FE->>UV: submitKyc(aadhaarHash, panHash)
    AD->>UV: verifyKyc(wallet, offChainRef)
    Note over API: Admin also updates DB kyc_status when wiring exists
```

**MVP rule:** Hashes only on-chain. Raw Aadhaar/PAN must not be logged or stored in production-shaped tables.

---

## 3. Register / mint property

```mermaid
sequenceDiagram
    actor S as Seller or Admin
    participant FE as Frontend
    participant API as Backend
    participant IPFS as IPFS
    participant PR as PropertyRegistry
    participant DB as PostgreSQL

    S->>API: POST /api/properties + optional PDF
    API->>IPFS: upload document + metadata JSON
    alt IPFS unavailable
        API->>API: use provided CID / skip file
    end
    API->>PR: mintProperty(owner, metadataURI, docHash, legalRef)
    PR-->>API: propertyId
    API->>DB: properties + legal_agreements (survey placeholder)
```

On-chain fields: owner, metadata URI, document hash, **legal reference string** (survey / “PENDING-REGISTRATION”).

---

## 4. Buy / sell with escrow

```mermaid
sequenceDiagram
    actor B as Buyer
    actor S as Seller
    participant FE as Buy/Sell UI
    participant API as Backend
    participant OT as OwnershipTransfer
    participant E as EscrowPayment
    participant PR as PropertyRegistry

    B->>FE: Accept disclaimer + initiate
    FE->>API: POST /api/deals (disclaimerAccepted true)
    FE->>OT: initiatePurchase(dealId, propertyId, price)
    OT->>E: createEscrow
    B->>OT: depositPurchase + POL
    OT->>E: deposit
    S->>OT: confirmTransfer
    OT->>PR: transferProperty(buyer)
    OT->>E: release to seller
    FE->>API: PATCH deal status + tx hashes
```

```mermaid
stateDiagram-v2
    [*] --> Initiated: initiatePurchase
    Initiated --> Deposited: full deposit
    Deposited --> Completed: seller confirmTransfer
    Initiated --> Cancelled: cancelPurchase
    Deposited --> Cancelled: cancel + refund
```

**Off-chain after Completed:** parties still need a **registered sale deed**. Backend `legal_agreements` is the mapping hook, not proof of mutation of government title.

---

## 5. Rental

```mermaid
sequenceDiagram
    actor O as Owner
    actor T as Tenant
    participant RA as RentalAgreement
    participant API as Backend
    participant CRON as cron:rent

    O->>RA: createAgreement
    O->>API: POST /api/rentals
    T->>RA: signAgreement → Active
    T->>RA: payRent (POL >= monthlyRent)
    CRON->>RA: isRentDue
    CRON->>API: audit_logs reminder
    Note over T,RA: No automatic wallet debit in MVP
```

```mermaid
stateDiagram-v2
    [*] --> Draft: createAgreement
    Draft --> Active: tenant signAgreement
    Active --> Terminated: terminateAgreement
    Active --> Expired: after endDate
```

---

## 6. Legal mapping (parallel layer)

```mermaid
flowchart TB
    subgraph Trust["On-chain trust"]
        PID[propertyId]
        HASH[IPFS document hash]
        OWN[current owner address]
    end
    subgraph Legal["Off-chain legal"]
        SUR[survey / khata]
        REG[sub-registrar number]
        DEED[sale deed CID]
    end
    PID --- SUR
    HASH --- DEED
    OWN -.->|intent only| REG
```

Government APIs stay **queued placeholders** (`uidai_verify`, `land_record_lookup`, `registration_status`).

---

## 7. Who talks to what

| User action | Frontend | Backend | Contract |
|-------------|----------|---------|----------|
| Connect | MetaMask | — | — |
| Register | POST `/api/users/register` | users table | — |
| KYC | POST `/kyc` + `submitKyc` | hashes + queue | UserVerification |
| Mint property | POST `/api/properties` | IPFS + DB | PropertyRegistry |
| Buy | `initiatePurchase` / `depositPurchase` | deals row | OwnershipTransfer + Escrow |
| Confirm sale | `confirmTransfer` | PATCH status | same + Registry |
| Rent | `create` / `sign` / `payRent` | rentals + cron | RentalAgreement |

---

## Happy-path checklist (copy into a demo)

- [ ] Two wallets on Amoy with test POL  
- [ ] User A: register seller, KYC, mint property #1  
- [ ] User B: register buyer, KYC, initiate + deposit  
- [ ] User A: confirmTransfer → B is `ownerOf(1)`  
- [ ] User A or B: create rental for C  
- [ ] User C: sign + payRent once  
- [ ] `npm run cron:rent` produces a reminder log  
- [ ] Disclaimer banner visible; deal had `disclaimerAccepted`
