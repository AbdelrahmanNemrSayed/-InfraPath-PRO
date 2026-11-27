-- ============================================================================
-- InfraPath Pro 2.0 — Production Multi-Tenant Relational Schema & Security
-- Schema Version: 2.0.0
-- Target Engine: PostgreSQL 15+
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Schemas
CREATE SCHEMA IF NOT EXISTS infrapath;
CREATE SCHEMA IF NOT EXISTS infrapath_auth;

-- Roles definition (Safe execution check)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'infrapath_admin') THEN
        CREATE ROLE infrapath_admin WITH LOGIN PASSWORD 'vault_admin_secret' NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'infrapath_app') THEN
        CREATE ROLE infrapath_app WITH LOGIN PASSWORD 'vault_app_secret' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'infrapath_audit') THEN
        CREATE ROLE infrapath_audit WITH LOGIN PASSWORD 'vault_audit_secret' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;
END
$$;

GRANT USAGE ON SCHEMA infrapath TO infrapath_app;
GRANT USAGE ON SCHEMA infrapath_auth TO infrapath_app;
GRANT USAGE ON SCHEMA infrapath TO infrapath_audit;

SET search_path TO infrapath, public;

-- ============================================================================
-- 1. AUTHENTICATION & UNFORGEABLE CONTEXT STORAGE (infrapath_auth)
-- ============================================================================

-- Active session context table: Bound strictly to (backend_pid, txid).
-- Holds verified caller identity for the active transaction.
CREATE UNLOGGED TABLE IF NOT EXISTS infrapath_auth.active_session_contexts (
    backend_pid INT NOT NULL,
    txid BIGINT NOT NULL,
    user_id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    workspace_role VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (backend_pid, txid)
);

-- Application role can NEVER write to session contexts directly!
REVOKE ALL ON infrapath_auth.active_session_contexts FROM PUBLIC;
REVOKE ALL ON infrapath_auth.active_session_contexts FROM infrapath_app;

CREATE TABLE IF NOT EXISTS infrapath_auth.signing_keys (
    key_id VARCHAR(32) PRIMARY KEY,
    key_secret BYTEA NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
REVOKE ALL ON infrapath_auth.signing_keys FROM PUBLIC;
REVOKE ALL ON infrapath_auth.signing_keys FROM infrapath_app;

CREATE TABLE IF NOT EXISTS infrapath_auth.session_nonces (
    nonce VARCHAR(64) PRIMARY KEY,
    user_id UUID NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_nonces_expiry ON infrapath_auth.session_nonces (expires_at);

-- ============================================================================
-- 2. TENANCY & WORKSPACE CORE (infrapath)
-- ============================================================================

CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug citext NOT NULL UNIQUE,
    plan VARCHAR(30) NOT NULL DEFAULT 'standard',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email citext NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, -- Argon2id hash
    full_name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_memberships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_role VARCHAR(30) NOT NULL DEFAULT 'member' CHECK (tenant_role IN ('owner', 'admin', 'member')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tenant_user UNIQUE (tenant_id, user_id)
);

CREATE TABLE IF NOT EXISTS workspaces (
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    slug citext NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT false,
    last_change_seq BIGINT NOT NULL DEFAULT 0, -- Protected sequence counter
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, id),
    CONSTRAINT uq_workspace_slug_per_tenant UNIQUE (tenant_id, slug)
);

CREATE TABLE IF NOT EXISTS workspace_memberships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workspace_role VARCHAR(30) NOT NULL DEFAULT 'engineer' CHECK (workspace_role IN ('admin', 'engineer', 'viewer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ws_membership_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE,
    CONSTRAINT uq_workspace_user UNIQUE (tenant_id, workspace_id, user_id)
);

-- ============================================================================
-- 3. DOMAIN ENTITIES (Scoped to Tenant + Workspace)
-- ============================================================================

CREATE TABLE IF NOT EXISTS settings (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id VARCHAR(50) NOT NULL DEFAULT 'current',
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_settings_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
    due_date DATE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_tasks_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS projects (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'In progress',
    progress INTEGER NOT NULL DEFAULT 0,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_projects_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS labs (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Not started',
    topology_ref UUID,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_labs_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subjects (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_subjects_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notes (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    tags TEXT[] NOT NULL DEFAULT '{}',
    forked_from_id UUID,
    vector_clock JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_notes_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS certifications (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'In progress',
    readiness INTEGER NOT NULL DEFAULT 0,
    exam_date DATE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_certs_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resources (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    url TEXT,
    category VARCHAR(100),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_resources_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS meta (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    key VARCHAR(100) NOT NULL,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, key),
    CONSTRAINT fk_meta_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

-- ============================================================================
-- 4. IPAM DOMAIN TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS ipam_address_spaces (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    is_default BOOLEAN NOT NULL DEFAULT false,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_as_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ipam_networks (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    address_space_id UUID NOT NULL,
    cidr CIDR NOT NULL,
    name VARCHAR(150) NOT NULL,
    gateway INET,
    vlan_id INTEGER,
    status VARCHAR(30) NOT NULL DEFAULT 'Active',
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_net_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_net_as FOREIGN KEY (tenant_id, workspace_id, address_space_id)
        REFERENCES ipam_address_spaces(tenant_id, workspace_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ipam_vlans (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    vlan_number INTEGER NOT NULL CHECK (vlan_number BETWEEN 1 AND 4094),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_vlan_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE,
    CONSTRAINT uq_vlan_workspace UNIQUE (tenant_id, workspace_id, vlan_number)
);

CREATE TABLE IF NOT EXISTS ipam_addresses (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    network_id UUID NOT NULL,
    ip_address INET NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Assigned',
    hostname VARCHAR(255),
    mac_address MACADDR,
    device_id UUID,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_addr_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_addr_net FOREIGN KEY (tenant_id, workspace_id, network_id)
        REFERENCES ipam_networks(tenant_id, workspace_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ipam_devices (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    hostname VARCHAR(255) NOT NULL,
    device_type VARCHAR(50) NOT NULL,
    primary_ip INET,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_dev_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

-- ============================================================================
-- 5. TOPOLOGY, SSH LAB & EXAMS
-- ============================================================================

CREATE TABLE IF NOT EXISTS topologies (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    layout_data JSONB NOT NULL DEFAULT '{"nodes":[],"links":[]}'::jsonb,
    forked_from_id UUID,
    vector_clock JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_topo_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ssh_devices (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    platform VARCHAR(50) NOT NULL, -- 'cisco_ios', 'fortinet', 'linux'
    pinned_ip INET NOT NULL,
    ssh_port INTEGER NOT NULL DEFAULT 22 CHECK (ssh_port BETWEEN 1 AND 65535),
    host_key_fingerprint VARCHAR(128) NOT NULL,
    last_verified_at TIMESTAMPTZ,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    hlc_timestamp VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_ssh_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    track VARCHAR(50) NOT NULL, -- 'CCNA_200_301', 'FORTINET_NSE4'
    domain VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    stem_en TEXT NOT NULL,
    stem_ar TEXT NOT NULL,
    options JSONB NOT NULL,
    correct_options JSONB NOT NULL, -- Isolated on cloud backend
    explanation_en TEXT NOT NULL,
    explanation_ar TEXT NOT NULL,
    difficulty VARCHAR(20) NOT NULL DEFAULT 'intermediate',
    source_provenance VARCHAR(50) NOT NULL DEFAULT 'original_authoring',
    authoring_status VARCHAR(30) NOT NULL DEFAULT 'approved',
    review_status VARCHAR(30) NOT NULL DEFAULT 'peer_reviewed',
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_eq_track_domain ON exam_questions (track, domain);

CREATE TABLE IF NOT EXISTS exam_sessions (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    id UUID NOT NULL DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exam_track VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'in_progress',
    score_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMPTZ,
    PRIMARY KEY (tenant_id, workspace_id, id),
    CONSTRAINT fk_exam_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

-- ============================================================================
-- 6. COMMIT-SAFE CHANGE FEED, IDEMPOTENCY & AUDIT
-- ============================================================================

CREATE TABLE IF NOT EXISTS workspace_changes (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    change_seq BIGINT NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    operation VARCHAR(20) NOT NULL, -- 'UPSERT', 'DELETE'
    vector_clock JSONB NOT NULL,
    hlc_timestamp VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    client_mutation_id VARCHAR(64) NOT NULL,
    committed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, change_seq),
    CONSTRAINT fk_changes_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_changes_feed_order ON workspace_changes (tenant_id, workspace_id, change_seq ASC);

CREATE TABLE IF NOT EXISTS sync_idempotency (
    tenant_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    client_mutation_id VARCHAR(64) NOT NULL,
    payload_hash VARCHAR(64) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'processing', -- 'processing', 'committed'
    response_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, workspace_id, client_mutation_id),
    CONSTRAINT fk_idempotency_workspace FOREIGN KEY (tenant_id, workspace_id)
        REFERENCES workspaces(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    workspace_id UUID,
    user_id UUID,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 7. SEQUENCER, BOOTSTRAP & HELPER FUNCTIONS
-- ============================================================================

-- Row-locked workspace change sequencer
CREATE OR REPLACE FUNCTION infrapath.allocate_workspace_change_seq(
    p_tenant_id UUID,
    p_workspace_id UUID
) RETURNS BIGINT AS $$
DECLARE
    v_next_seq BIGINT;
BEGIN
    UPDATE infrapath.workspaces
    SET last_change_seq = last_change_seq + 1,
        updated_at = CURRENT_TIMESTAMP
    WHERE tenant_id = p_tenant_id AND id = p_workspace_id
    RETURNING last_change_seq INTO v_next_seq;

    IF v_next_seq IS NULL THEN
        RAISE EXCEPTION 'Workspace not found or unauthorized for sequencing';
    END IF;

    RETURN v_next_seq;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = infrapath, pg_catalog, pg_temp;

REVOKE ALL ON FUNCTION infrapath.allocate_workspace_change_seq(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath.allocate_workspace_change_seq(UUID, UUID) TO infrapath_app;

-- Non-recursive authorization helpers (SECURITY DEFINER owned by table owner)
CREATE OR REPLACE FUNCTION infrapath_auth.is_tenant_owner(p_tenant_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM infrapath.tenant_memberships
        WHERE tenant_id = p_tenant_id AND user_id = p_user_id AND tenant_role = 'owner'
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = infrapath, pg_catalog, pg_temp;

CREATE OR REPLACE FUNCTION infrapath_auth.is_workspace_admin(p_tenant_id UUID, p_workspace_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM infrapath.workspace_memberships
        WHERE tenant_id = p_tenant_id AND workspace_id = p_workspace_id AND user_id = p_user_id AND workspace_role = 'admin'
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = infrapath, pg_catalog, pg_temp;

REVOKE ALL ON FUNCTION infrapath_auth.is_tenant_owner(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath_auth.is_tenant_owner(UUID, UUID) TO infrapath_app;

REVOKE ALL ON FUNCTION infrapath_auth.is_workspace_admin(UUID, UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath_auth.is_workspace_admin(UUID, UUID, UUID) TO infrapath_app;

-- Safe Context Retrieval Helpers reading from active_session_contexts
CREATE OR REPLACE FUNCTION infrapath.ctx_user() RETURNS UUID AS $$
DECLARE
    v_uid UUID;
BEGIN
    SELECT user_id INTO v_uid
    FROM infrapath_auth.active_session_contexts
    WHERE backend_pid = pg_backend_pid() AND txid = txid_current();
    RETURN v_uid;
END;
$$ LANGUAGE plpgsql STABLE PARALLEL SAFE SECURITY DEFINER SET search_path = infrapath_auth, pg_catalog, pg_temp;

CREATE OR REPLACE FUNCTION infrapath.ctx_tenant() RETURNS UUID AS $$
DECLARE
    v_tid UUID;
BEGIN
    SELECT tenant_id INTO v_tid
    FROM infrapath_auth.active_session_contexts
    WHERE backend_pid = pg_backend_pid() AND txid = txid_current();
    RETURN v_tid;
END;
$$ LANGUAGE plpgsql STABLE PARALLEL SAFE SECURITY DEFINER SET search_path = infrapath_auth, pg_catalog, pg_temp;

CREATE OR REPLACE FUNCTION infrapath.ctx_workspace() RETURNS UUID AS $$
DECLARE
    v_wid UUID;
BEGIN
    SELECT workspace_id INTO v_wid
    FROM infrapath_auth.active_session_contexts
    WHERE backend_pid = pg_backend_pid() AND txid = txid_current();
    RETURN v_wid;
END;
$$ LANGUAGE plpgsql STABLE PARALLEL SAFE SECURITY DEFINER SET search_path = infrapath_auth, pg_catalog, pg_temp;

CREATE OR REPLACE FUNCTION infrapath.ctx_role() RETURNS VARCHAR AS $$
DECLARE
    v_role VARCHAR(30);
BEGIN
    SELECT workspace_role INTO v_role
    FROM infrapath_auth.active_session_contexts
    WHERE backend_pid = pg_backend_pid() AND txid = txid_current();
    RETURN v_role;
END;
$$ LANGUAGE plpgsql STABLE PARALLEL SAFE SECURITY DEFINER SET search_path = infrapath_auth, pg_catalog, pg_temp;

REVOKE ALL ON FUNCTION infrapath.ctx_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath.ctx_user() TO infrapath_app;

REVOKE ALL ON FUNCTION infrapath.ctx_tenant() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath.ctx_tenant() TO infrapath_app;

REVOKE ALL ON FUNCTION infrapath.ctx_workspace() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath.ctx_workspace() TO infrapath_app;

REVOKE ALL ON FUNCTION infrapath.ctx_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath.ctx_role() TO infrapath_app;

-- Bootstrap procedure with atomic concurrency lock
CREATE OR REPLACE FUNCTION infrapath_auth.bootstrap_initial_tenant_owner(
    p_owner_email citext,
    p_password_hash VARCHAR(255),
    p_owner_full_name VARCHAR(150),
    p_tenant_name VARCHAR(100),
    p_tenant_slug citext,
    p_workspace_name VARCHAR(100),
    p_workspace_slug citext
) RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_tenant_id UUID;
    v_workspace_id UUID;
BEGIN
    -- Acquire transaction advisory lock to guarantee atomic one-time execution
    IF NOT pg_try_advisory_xact_lock(hashtext('infrapath_bootstrap_lock')) THEN
        RAISE EXCEPTION 'Bootstrap lock contention: Another bootstrap transaction is active';
    END IF;

    IF EXISTS (SELECT 1 FROM infrapath.users) THEN
        RAISE EXCEPTION 'Bootstrap rejected: Database cluster is already provisioned with users';
    END IF;

    INSERT INTO infrapath.users (email, password_hash, full_name)
    VALUES (p_owner_email, p_password_hash, p_owner_full_name)
    RETURNING id INTO v_user_id;

    INSERT INTO infrapath.tenants (name, slug, plan)
    VALUES (p_tenant_name, p_tenant_slug, 'enterprise')
    RETURNING id INTO v_tenant_id;

    INSERT INTO infrapath.tenant_memberships (tenant_id, user_id, tenant_role)
    VALUES (v_tenant_id, v_user_id, 'owner');

    INSERT INTO infrapath.workspaces (tenant_id, name, slug, is_default, last_change_seq)
    VALUES (v_tenant_id, p_workspace_name, p_workspace_slug, true, 0)
    RETURNING id INTO v_workspace_id;

    INSERT INTO infrapath.workspace_memberships (tenant_id, workspace_id, user_id, workspace_role)
    VALUES (v_tenant_id, v_workspace_id, v_user_id, 'admin');

    RETURN jsonb_build_object(
        'status', 'bootstrapped',
        'userId', v_user_id,
        'tenantId', v_tenant_id,
        'workspaceId', v_workspace_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = infrapath, infrapath_auth, pg_catalog, pg_temp;

REVOKE ALL ON FUNCTION infrapath_auth.bootstrap_initial_tenant_owner FROM PUBLIC;
GRANT EXECUTE ON FUNCTION infrapath_auth.bootstrap_initial_tenant_owner TO infrapath_admin;

-- ============================================================================
-- 8. ROW LEVEL SECURITY POLICIES (ALL 26 TABLES)
-- ============================================================================

-- 1. TENANTS
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY; ALTER TABLE tenants FORCE ROW LEVEL SECURITY;
CREATE POLICY p_tenants_select ON tenants FOR SELECT USING (id = infrapath.ctx_tenant());
CREATE POLICY p_tenants_insert ON tenants FOR INSERT WITH CHECK (false);
CREATE POLICY p_tenants_update ON tenants FOR UPDATE USING (
    id = infrapath.ctx_tenant() AND infrapath_auth.is_tenant_owner(id, infrapath.ctx_user())
) WITH CHECK (id = infrapath.ctx_tenant());
CREATE POLICY p_tenants_delete ON tenants FOR DELETE USING (false);

-- 2. USERS
ALTER TABLE users ENABLE ROW LEVEL SECURITY; ALTER TABLE users FORCE ROW LEVEL SECURITY;
CREATE POLICY p_users_select ON users FOR SELECT USING (
    id = infrapath.ctx_user() OR EXISTS (
        SELECT 1 FROM infrapath.workspace_memberships wm
        WHERE wm.tenant_id = infrapath.ctx_tenant()
          AND wm.workspace_id = infrapath.ctx_workspace()
          AND wm.user_id = users.id
    )
);
CREATE POLICY p_users_insert ON users FOR INSERT WITH CHECK (id = infrapath.ctx_user());
CREATE POLICY p_users_update ON users FOR UPDATE USING (id = infrapath.ctx_user()) WITH CHECK (id = infrapath.ctx_user());
CREATE POLICY p_users_delete ON users FOR DELETE USING (false);

-- 3. TENANT_MEMBERSHIPS
ALTER TABLE tenant_memberships ENABLE ROW LEVEL SECURITY; ALTER TABLE tenant_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY p_tm_select ON tenant_memberships FOR SELECT USING (tenant_id = infrapath.ctx_tenant());
CREATE POLICY p_tm_insert ON tenant_memberships FOR INSERT WITH CHECK (
    tenant_id = infrapath.ctx_tenant() AND infrapath_auth.is_tenant_owner(tenant_id, infrapath.ctx_user())
);
CREATE POLICY p_tm_update ON tenant_memberships FOR UPDATE USING (
    tenant_id = infrapath.ctx_tenant() AND infrapath_auth.is_tenant_owner(tenant_id, infrapath.ctx_user())
) WITH CHECK (tenant_id = infrapath.ctx_tenant());
CREATE POLICY p_tm_delete ON tenant_memberships FOR DELETE USING (
    tenant_id = infrapath.ctx_tenant() AND infrapath_auth.is_tenant_owner(tenant_id, infrapath.ctx_user())
);

-- 4. WORKSPACES
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY; ALTER TABLE workspaces FORCE ROW LEVEL SECURITY;
CREATE POLICY p_ws_select ON workspaces FOR SELECT USING (
    tenant_id = infrapath.ctx_tenant() AND id = infrapath.ctx_workspace()
);
CREATE POLICY p_ws_insert ON workspaces FOR INSERT WITH CHECK (
    tenant_id = infrapath.ctx_tenant() AND infrapath_auth.is_tenant_owner(tenant_id, infrapath.ctx_user())
);
CREATE POLICY p_ws_update ON workspaces FOR UPDATE USING (
    tenant_id = infrapath.ctx_tenant() AND id = infrapath.ctx_workspace()
    AND infrapath_auth.is_workspace_admin(tenant_id, id, infrapath.ctx_user())
) WITH CHECK (tenant_id = infrapath.ctx_tenant());
CREATE POLICY p_ws_delete ON workspaces FOR DELETE USING (false);

-- 5. WORKSPACE_MEMBERSHIPS
ALTER TABLE workspace_memberships ENABLE ROW LEVEL SECURITY; ALTER TABLE workspace_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY p_wm_select ON workspace_memberships FOR SELECT USING (
    tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace()
);
CREATE POLICY p_wm_insert ON workspace_memberships FOR INSERT WITH CHECK (
    tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace()
    AND infrapath_auth.is_workspace_admin(tenant_id, workspace_id, infrapath.ctx_user())
);
CREATE POLICY p_wm_update ON workspace_memberships FOR UPDATE USING (
    tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace()
    AND infrapath_auth.is_workspace_admin(tenant_id, workspace_id, infrapath.ctx_user())
) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_wm_delete ON workspace_memberships FOR DELETE USING (
    tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace()
    AND infrapath_auth.is_workspace_admin(tenant_id, workspace_id, infrapath.ctx_user())
);

-- 6. SETTINGS
ALTER TABLE settings ENABLE ROW LEVEL SECURITY; ALTER TABLE settings FORCE ROW LEVEL SECURITY;
CREATE POLICY p_settings_s ON settings FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_settings_i ON settings FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_settings_u ON settings FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_settings_d ON settings FOR DELETE USING (false);

-- 7. TASKS
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY; ALTER TABLE tasks FORCE ROW LEVEL SECURITY;
CREATE POLICY p_tasks_s ON tasks FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_tasks_i ON tasks FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_tasks_u ON tasks FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_tasks_d ON tasks FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 8. PROJECTS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY; ALTER TABLE projects FORCE ROW LEVEL SECURITY;
CREATE POLICY p_projects_s ON projects FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_projects_i ON projects FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_projects_u ON projects FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_projects_d ON projects FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 9. LABS
ALTER TABLE labs ENABLE ROW LEVEL SECURITY; ALTER TABLE labs FORCE ROW LEVEL SECURITY;
CREATE POLICY p_labs_s ON labs FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_labs_i ON labs FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_labs_u ON labs FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_labs_d ON labs FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 10. SUBJECTS
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY; ALTER TABLE subjects FORCE ROW LEVEL SECURITY;
CREATE POLICY p_subjects_s ON subjects FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_subjects_i ON subjects FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_subjects_u ON subjects FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_subjects_d ON subjects FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 11. NOTES
ALTER TABLE notes ENABLE ROW LEVEL SECURITY; ALTER TABLE notes FORCE ROW LEVEL SECURITY;
CREATE POLICY p_notes_s ON notes FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_notes_i ON notes FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_notes_u ON notes FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_notes_d ON notes FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 12. CERTIFICATIONS
ALTER TABLE certifications ENABLE ROW LEVEL SECURITY; ALTER TABLE certifications FORCE ROW LEVEL SECURITY;
CREATE POLICY p_certs_s ON certifications FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_certs_i ON certifications FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_certs_u ON certifications FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_certs_d ON certifications FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 13. RESOURCES
ALTER TABLE resources ENABLE ROW LEVEL SECURITY; ALTER TABLE resources FORCE ROW LEVEL SECURITY;
CREATE POLICY p_resources_s ON resources FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_resources_i ON resources FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_resources_u ON resources FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_resources_d ON resources FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 14. META
ALTER TABLE meta ENABLE ROW LEVEL SECURITY; ALTER TABLE meta FORCE ROW LEVEL SECURITY;
CREATE POLICY p_meta_s ON meta FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_meta_i ON meta FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_meta_u ON meta FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_meta_d ON meta FOR DELETE USING (false);

-- 15. IPAM_ADDRESS_SPACES
ALTER TABLE ipam_address_spaces ENABLE ROW LEVEL SECURITY; ALTER TABLE ipam_address_spaces FORCE ROW LEVEL SECURITY;
CREATE POLICY p_as_s ON ipam_address_spaces FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_as_i ON ipam_address_spaces FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_as_u ON ipam_address_spaces FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_as_d ON ipam_address_spaces FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 16. IPAM_NETWORKS
ALTER TABLE ipam_networks ENABLE ROW LEVEL SECURITY; ALTER TABLE ipam_networks FORCE ROW LEVEL SECURITY;
CREATE POLICY p_net_s ON ipam_networks FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_net_i ON ipam_networks FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_net_u ON ipam_networks FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_net_d ON ipam_networks FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 17. IPAM_VLANS
ALTER TABLE ipam_vlans ENABLE ROW LEVEL SECURITY; ALTER TABLE ipam_vlans FORCE ROW LEVEL SECURITY;
CREATE POLICY p_vlan_s ON ipam_vlans FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_vlan_i ON ipam_vlans FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_vlan_u ON ipam_vlans FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_vlan_d ON ipam_vlans FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 18. IPAM_ADDRESSES
ALTER TABLE ipam_addresses ENABLE ROW LEVEL SECURITY; ALTER TABLE ipam_addresses FORCE ROW LEVEL SECURITY;
CREATE POLICY p_addr_s ON ipam_addresses FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_addr_i ON ipam_addresses FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_addr_u ON ipam_addresses FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_addr_d ON ipam_addresses FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 19. IPAM_DEVICES
ALTER TABLE ipam_devices ENABLE ROW LEVEL SECURITY; ALTER TABLE ipam_devices FORCE ROW LEVEL SECURITY;
CREATE POLICY p_dev_s ON ipam_devices FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_dev_i ON ipam_devices FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_dev_u ON ipam_devices FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_dev_d ON ipam_devices FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 20. TOPOLOGIES
ALTER TABLE topologies ENABLE ROW LEVEL SECURITY; ALTER TABLE topologies FORCE ROW LEVEL SECURITY;
CREATE POLICY p_topo_s ON topologies FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_topo_i ON topologies FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_topo_u ON topologies FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_topo_d ON topologies FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 21. SSH_DEVICES
ALTER TABLE ssh_devices ENABLE ROW LEVEL SECURITY; ALTER TABLE ssh_devices FORCE ROW LEVEL SECURITY;
CREATE POLICY p_ssh_s ON ssh_devices FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_ssh_i ON ssh_devices FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_ssh_u ON ssh_devices FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer')) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_ssh_d ON ssh_devices FOR DELETE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() = 'admin');

-- 22. EXAM_QUESTIONS
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY; ALTER TABLE exam_questions FORCE ROW LEVEL SECURITY;
CREATE POLICY p_eq_s ON exam_questions FOR SELECT USING (true);
CREATE POLICY p_eq_i ON exam_questions FOR INSERT WITH CHECK (false);
CREATE POLICY p_eq_u ON exam_questions FOR UPDATE USING (false);
CREATE POLICY p_eq_d ON exam_questions FOR DELETE USING (false);

-- 23. EXAM_SESSIONS
ALTER TABLE exam_sessions ENABLE ROW LEVEL SECURITY; ALTER TABLE exam_sessions FORCE ROW LEVEL SECURITY;
CREATE POLICY p_es_s ON exam_sessions FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_es_i ON exam_sessions FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND user_id = infrapath.ctx_user());
CREATE POLICY p_es_u ON exam_sessions FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND user_id = infrapath.ctx_user()) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_es_d ON exam_sessions FOR DELETE USING (false);

-- 24. WORKSPACE_CHANGES
ALTER TABLE workspace_changes ENABLE ROW LEVEL SECURITY; ALTER TABLE workspace_changes FORCE ROW LEVEL SECURITY;
CREATE POLICY p_wc_s ON workspace_changes FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_wc_i ON workspace_changes FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace() AND infrapath.ctx_role() IN ('admin', 'engineer'));
CREATE POLICY p_wc_u ON workspace_changes FOR UPDATE USING (false);
CREATE POLICY p_wc_d ON workspace_changes FOR DELETE USING (false);

-- 25. SYNC_IDEMPOTENCY
ALTER TABLE sync_idempotency ENABLE ROW LEVEL SECURITY; ALTER TABLE sync_idempotency FORCE ROW LEVEL SECURITY;
CREATE POLICY p_si_s ON sync_idempotency FOR SELECT USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_si_i ON sync_idempotency FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_si_u ON sync_idempotency FOR UPDATE USING (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace()) WITH CHECK (tenant_id = infrapath.ctx_tenant() AND workspace_id = infrapath.ctx_workspace());
CREATE POLICY p_si_d ON sync_idempotency FOR DELETE USING (false);

-- 26. AUDIT_LOGS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY; ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY p_al_s ON audit_logs FOR SELECT USING (
    tenant_id = infrapath.ctx_tenant() AND (
        workspace_id IS NULL OR workspace_id = infrapath.ctx_workspace()
    ) AND infrapath.ctx_role() = 'admin'
);
CREATE POLICY p_al_i ON audit_logs FOR INSERT WITH CHECK (tenant_id = infrapath.ctx_tenant());
CREATE POLICY p_al_u ON audit_logs FOR UPDATE USING (false);
CREATE POLICY p_al_d ON audit_logs FOR DELETE USING (false);

-- ============================================================================
-- 9. PERMISSION GRANTS & SENSITIVE COLUMN REVOCATIONS
-- ============================================================================

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA infrapath TO infrapath_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA infrapath TO infrapath_app;

-- REVOKE direct application modification of sequence counter!
REVOKE UPDATE (last_change_seq) ON workspaces FROM infrapath_app;

-- REVOKE direct tampering with audit logs
REVOKE UPDATE, DELETE ON audit_logs FROM infrapath_app;
