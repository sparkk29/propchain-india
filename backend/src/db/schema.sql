-- Property Blockchain India - PostgreSQL Schema
-- Off-chain authoritative legal records; on-chain is parallel trust layer

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE user_role AS ENUM ('admin', 'buyer', 'seller', 'tenant');
CREATE TYPE kyc_status AS ENUM ('none', 'pending', 'verified', 'rejected');
CREATE TYPE deal_status AS ENUM ('initiated', 'deposited', 'completed', 'cancelled');
CREATE TYPE agreement_status AS ENUM ('draft', 'active', 'terminated', 'expired');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_address VARCHAR(42) UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'buyer',
    kyc_status kyc_status NOT NULL DEFAULT 'none',
  aadhaar_hash VARCHAR(66),
    pan_hash VARCHAR(66),
    full_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    on_chain_property_id BIGINT UNIQUE,
    owner_wallet VARCHAR(42) NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    location_city VARCHAR(100),
    location_state VARCHAR(100) DEFAULT 'India',
    location_pincode VARCHAR(10),
    size_sqft NUMERIC(12, 2),
    property_type VARCHAR(50),
    metadata_ipfs_cid VARCHAR(255),
    document_ipfs_cid VARCHAR(255),
    metadata_uri TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Off-chain legal agreement mapping (authoritative for legal title)
CREATE TABLE legal_agreements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    agreement_type VARCHAR(50) NOT NULL, -- sale_deed, lease, mortgage, etc.
    government_registration_number VARCHAR(255),
    sub_registrar_office VARCHAR(255),
    survey_number VARCHAR(100),
    khata_number VARCHAR(100),
    execution_date DATE,
    registration_date DATE,
    document_ipfs_cid VARCHAR(255) NOT NULL,
    on_chain_document_hash VARCHAR(255),
    is_legally_binding BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    -- Government API integration placeholders
    uidai_verification_ref VARCHAR(255),
    land_records_api_ref VARCHAR(255),   -- Bhulekh / Dharani / state portal
    registration_api_ref VARCHAR(255),   -- Sub-registrar integration
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE purchase_deals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deal_id_bytes32 VARCHAR(66) UNIQUE NOT NULL,
    property_id UUID NOT NULL REFERENCES properties(id),
    buyer_wallet VARCHAR(42) NOT NULL,
    seller_wallet VARCHAR(42) NOT NULL,
    price_wei NUMERIC(78, 0) NOT NULL,
    status deal_status NOT NULL DEFAULT 'initiated',
    escrow_tx_hash VARCHAR(66),
    completion_tx_hash VARCHAR(66),
    legal_agreement_id UUID REFERENCES legal_agreements(id),
    disclaimer_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rental_agreements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agreement_id_bytes32 VARCHAR(66) UNIQUE NOT NULL,
    property_id UUID NOT NULL REFERENCES properties(id),
    owner_wallet VARCHAR(42) NOT NULL,
    tenant_wallet VARCHAR(42) NOT NULL,
    monthly_rent_inr NUMERIC(14, 2) NOT NULL,
    monthly_rent_wei NUMERIC(78, 0),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status agreement_status NOT NULL DEFAULT 'draft',
    document_ipfs_cid VARCHAR(255),
    last_rent_paid_period INT DEFAULT 0,
    next_rent_due_at TIMESTAMPTZ,
    legal_agreement_id UUID REFERENCES legal_agreements(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID REFERENCES properties(id),
    user_id UUID REFERENCES users(id),
    document_type VARCHAR(100) NOT NULL,
    ipfs_cid VARCHAR(255) NOT NULL,
    on_chain_hash VARCHAR(255),
    file_name VARCHAR(500),
    mime_type VARCHAR(100),
    uploaded_by_wallet VARCHAR(42),
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    action VARCHAR(100) NOT NULL,
    actor_wallet VARCHAR(42),
    payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE government_api_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_type VARCHAR(100) NOT NULL, -- uidai_verify, land_record_lookup, registration_status
    payload JSONB NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    response JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ
);

CREATE INDEX idx_properties_owner ON properties(owner_wallet);
CREATE INDEX idx_legal_agreements_property ON legal_agreements(property_id);
CREATE INDEX idx_rental_due ON rental_agreements(next_rent_due_at) WHERE status = 'active';
