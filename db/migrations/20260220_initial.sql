-- ComplianceGenius Initial Schema
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE regulations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    geo_scope VARCHAR(255) NOT NULL, -- "city", "state", "country", etc.
    region_code VARCHAR(20) NOT NULL, -- "IN-MH", "US-CA" etc.
    industry VARCHAR(100),
    title VARCHAR(255),
    description TEXT NOT NULL,
    effective_date DATE,
    url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE compliance_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    regulation_id UUID REFERENCES regulations(id) ON DELETE CASCADE,
    due_date DATE,
    status VARCHAR(50) DEFAULT 'pending',
    assigned_to UUID REFERENCES users(id),
    completed_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    doc_type VARCHAR(100),
    is_verified BOOLEAN DEFAULT false,
    uploaded_by UUID REFERENCES users(id),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE ai_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    check_type VARCHAR(100),
    ai_result JSONB,
    checked_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX idx_regulations_region ON regulations(region_code);
CREATE INDEX idx_tasks_org ON compliance_tasks(organization_id);
CREATE INDEX idx_documents_org ON documents(organization_id);
