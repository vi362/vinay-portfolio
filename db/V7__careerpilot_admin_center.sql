-- =============================================================================
-- CareerPilot AI — Level 2 Admin Control Center PostgreSQL Flyway Migration
-- Version: V7 (extends V6__careerpilot_postgres_schema.sql)
-- Reuses existing users/roles/permissions/agent_runs/agent_tasks/audit_logs.
-- =============================================================================

-- 1. Granular Admin RBAC extensions
CREATE TABLE IF NOT EXISTS admin_roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(64) NOT NULL UNIQUE,
    label       VARCHAR(120) NOT NULL,
    description VARCHAR(255),
    is_system   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_permissions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(96) NOT NULL UNIQUE,
    module      VARCHAR(64) NOT NULL,
    description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS admin_role_permissions (
    role_id       UUID NOT NULL REFERENCES admin_roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES admin_permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS admin_user_roles (
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id     UUID NOT NULL REFERENCES admin_roles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id        UUID REFERENCES users(id) ON DELETE SET NULL,
    admin_email     VARCHAR(255),
    admin_role      VARCHAR(64),
    action          VARCHAR(96) NOT NULL,
    module          VARCHAR(64) NOT NULL,
    resource_id     VARCHAR(160),
    previous_config JSONB,
    new_config      JSONB,
    ip_address      VARCHAR(64),
    correlation_id  VARCHAR(96),
    result          VARCHAR(24) NOT NULL DEFAULT 'SUCCESS',
    reason          TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cp_admin_audit_created ON admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cp_admin_audit_module ON admin_audit_logs(module, action);

-- 2. Dynamic Configuration Engine & Feature Flags
CREATE TABLE IF NOT EXISTS system_settings (
    setting_key     VARCHAR(128) PRIMARY KEY,
    value_json      JSONB NOT NULL,
    data_type       VARCHAR(24) NOT NULL,
    category        VARCHAR(48) NOT NULL,
    description     VARCHAR(255),
    validation_rule JSONB NOT NULL DEFAULT '{}'::jsonb,
    default_value   JSONB NOT NULL,
    current_version INTEGER NOT NULL DEFAULT 1,
    enabled         BOOLEAN NOT NULL DEFAULT TRUE,
    modified_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_setting_versions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key     VARCHAR(128) NOT NULL REFERENCES system_settings(setting_key) ON DELETE CASCADE,
    version_number  INTEGER NOT NULL,
    value_json      JSONB NOT NULL,
    changed_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    reason          TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (setting_key, version_number)
);

CREATE TABLE IF NOT EXISTS feature_flags (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_key     VARCHAR(96) NOT NULL UNIQUE,
    feature_name    VARCHAR(160) NOT NULL,
    description     VARCHAR(255),
    enabled         BOOLEAN NOT NULL DEFAULT TRUE,
    environment     VARCHAR(32) NOT NULL DEFAULT 'production',
    conditions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. AI Providers, Models, Budgets & Usage
CREATE TABLE IF NOT EXISTS ai_provider_configs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_key        VARCHAR(48) NOT NULL UNIQUE,
    display_name        VARCHAR(120) NOT NULL,
    api_endpoint        VARCHAR(500),
    encrypted_api_key   TEXT,
    enabled             BOOLEAN NOT NULL DEFAULT FALSE,
    is_default          BOOLEAN NOT NULL DEFAULT FALSE,
    is_fallback         BOOLEAN NOT NULL DEFAULT FALSE,
    status              VARCHAR(32) NOT NULL DEFAULT 'NOT_CONFIGURED',
    last_tested_at      TIMESTAMPTZ,
    last_error          TEXT,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_model_configs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id         UUID NOT NULL REFERENCES ai_provider_configs(id) ON DELETE CASCADE,
    model_name          VARCHAR(120) NOT NULL,
    model_type          VARCHAR(24) NOT NULL DEFAULT 'CHAT',
    enabled             BOOLEAN NOT NULL DEFAULT TRUE,
    context_limit       INTEGER NOT NULL DEFAULT 128000,
    max_output_tokens   INTEGER NOT NULL DEFAULT 4096,
    default_temperature NUMERIC(3,2) NOT NULL DEFAULT 0.20,
    timeout_ms          INTEGER NOT NULL DEFAULT 30000,
    max_retries         SMALLINT NOT NULL DEFAULT 2,
    input_cost_per_1k   NUMERIC(10,6) NOT NULL DEFAULT 0,
    output_cost_per_1k  NUMERIC(10,6) NOT NULL DEFAULT 0,
    UNIQUE (provider_id, model_name)
);

CREATE TABLE IF NOT EXISTS ai_budget_policies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_token_limit   BIGINT NOT NULL DEFAULT 500000,
    monthly_token_limit BIGINT NOT NULL DEFAULT 10000000,
    daily_spend_limit   NUMERIC(10,2) NOT NULL DEFAULT 10.00,
    monthly_spend_limit NUMERIC(10,2) NOT NULL DEFAULT 200.00,
    per_user_daily_tok  INTEGER NOT NULL DEFAULT 50000,
    warning_threshold_pct SMALLINT NOT NULL DEFAULT 80,
    hard_limit_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_usage_records (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    agent_id        VARCHAR(64),
    provider_key    VARCHAR(48) NOT NULL,
    model_name      VARCHAR(120) NOT NULL,
    input_tokens    INTEGER NOT NULL DEFAULT 0,
    output_tokens   INTEGER NOT NULL DEFAULT 0,
    estimated_cost  NUMERIC(10,6) NOT NULL DEFAULT 0,
    status          VARCHAR(24) NOT NULL DEFAULT 'SUCCESS',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Agent Controls, Tool Permissions & Execution Logs
CREATE TABLE IF NOT EXISTS agent_configs (
    id                  VARCHAR(64) PRIMARY KEY,
    name                VARCHAR(160) NOT NULL,
    enabled             BOOLEAN NOT NULL DEFAULT TRUE,
    status              VARCHAR(24) NOT NULL DEFAULT 'IDLE',
    provider_key        VARCHAR(48),
    model_name          VARCHAR(120),
    priority            SMALLINT NOT NULL DEFAULT 5,
    max_retries         SMALLINT NOT NULL DEFAULT 2,
    timeout_ms          INTEGER NOT NULL DEFAULT 30000,
    max_concurrency     SMALLINT NOT NULL DEFAULT 2,
    daily_run_limit     INTEGER NOT NULL DEFAULT 100,
    schedule_cron       VARCHAR(64),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_tool_permissions (
    agent_id    VARCHAR(64) NOT NULL REFERENCES agent_configs(id) ON DELETE CASCADE,
    tool_name   VARCHAR(96) NOT NULL,
    allowed     BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (agent_id, tool_name)
);

-- 5. Job Source Configs, Sync Logs & Search Templates
CREATE TABLE IF NOT EXISTS job_source_configs (
    id                  VARCHAR(64) PRIMARY KEY,
    display_name        VARCHAR(120) NOT NULL,
    enabled             BOOLEAN NOT NULL DEFAULT FALSE,
    status              VARCHAR(32) NOT NULL DEFAULT 'NOT_CONFIGURED',
    polling_interval_m  INTEGER NOT NULL DEFAULT 60,
    result_limit        INTEGER NOT NULL DEFAULT 50,
    retry_limit         SMALLINT NOT NULL DEFAULT 2,
    timeout_ms          INTEGER NOT NULL DEFAULT 12000,
    dedup_enabled       BOOLEAN NOT NULL DEFAULT TRUE,
    last_sync_at        TIMESTAMPTZ,
    last_error          TEXT,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_source_sync_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id       VARCHAR(64) NOT NULL REFERENCES job_source_configs(id) ON DELETE CASCADE,
    status          VARCHAR(24) NOT NULL,
    items_fetched   INTEGER NOT NULL DEFAULT 0,
    items_added     INTEGER NOT NULL DEFAULT 0,
    error_message   TEXT,
    duration_ms     INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_search_templates (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                VARCHAR(160) NOT NULL,
    job_titles          JSONB NOT NULL DEFAULT '[]'::jsonb,
    locations           JSONB NOT NULL DEFAULT '[]'::jsonb,
    min_exp_years       NUMERIC(4,1) NOT NULL DEFAULT 0,
    max_exp_years       NUMERIC(4,1) NOT NULL DEFAULT 1,
    min_match_score     SMALLINT NOT NULL DEFAULT 60,
    employment_types    JSONB NOT NULL DEFAULT '[]'::jsonb,
    work_modes          JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_default          BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Explainable Matching Weights & History
CREATE TABLE IF NOT EXISTS matching_configurations (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    technical_skills_pct    SMALLINT NOT NULL DEFAULT 40,
    experience_pct          SMALLINT NOT NULL DEFAULT 20,
    role_relevance_pct      SMALLINT NOT NULL DEFAULT 15,
    location_pct            SMALLINT NOT NULL DEFAULT 10,
    employment_pref_pct     SMALLINT NOT NULL DEFAULT 10,
    other_pref_pct          SMALLINT NOT NULL DEFAULT 5,
    min_match_threshold     SMALLINT NOT NULL DEFAULT 60,
    updated_by              UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (technical_skills_pct + experience_pct + role_relevance_pct + location_pct + employment_pref_pct + other_pref_pct = 100)
);

-- 7. Prompt Management & Version History
CREATE TABLE IF NOT EXISTS agent_prompts (
    id              VARCHAR(64) PRIMARY KEY,
    category        VARCHAR(64) NOT NULL,
    name            VARCHAR(160) NOT NULL,
    active_version  INTEGER NOT NULL DEFAULT 1,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prompt_versions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_id       VARCHAR(64) NOT NULL REFERENCES agent_prompts(id) ON DELETE CASCADE,
    version_number  INTEGER NOT NULL,
    status          VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    system_prompt   TEXT NOT NULL,
    variables_json  JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    change_note     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (prompt_id, version_number)
);

-- 8. Automation Policies, Notifications, Integrations & Security
CREATE TABLE IF NOT EXISTS automation_policies (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    global_pause                BOOLEAN NOT NULL DEFAULT FALSE,
    default_mode                VARCHAR(24) NOT NULL DEFAULT 'ASSISTED',
    auto_discovery_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
    auto_analysis_enabled       BOOLEAN NOT NULL DEFAULT TRUE,
    auto_matching_enabled       BOOLEAN NOT NULL DEFAULT TRUE,
    auto_resume_tailor_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
    auto_cover_letter_enabled   BOOLEAN NOT NULL DEFAULT FALSE,
    auto_submission_enabled     BOOLEAN NOT NULL DEFAULT FALSE,
    daily_job_limit             INTEGER NOT NULL DEFAULT 200,
    daily_prep_limit            INTEGER NOT NULL DEFAULT 20,
    daily_submit_limit          INTEGER NOT NULL DEFAULT 5,
    min_match_score             SMALLINT NOT NULL DEFAULT 75,
    blocked_companies           JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_configs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email_enabled       BOOLEAN NOT NULL DEFAULT FALSE,
    in_app_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
    job_alerts_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
    high_match_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
    interview_reminders BOOLEAN NOT NULL DEFAULT TRUE,
    agent_error_alerts  BOOLEAN NOT NULL DEFAULT TRUE,
    weekly_digest       BOOLEAN NOT NULL DEFAULT FALSE,
    quiet_hours_start   VARCHAR(8) DEFAULT '22:00',
    quiet_hours_end     VARCHAR(8) DEFAULT '08:00',
    retention_days      INTEGER NOT NULL DEFAULT 90,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_templates (
    id          VARCHAR(64) PRIMARY KEY,
    name        VARCHAR(160) NOT NULL,
    channel     VARCHAR(24) NOT NULL DEFAULT 'IN_APP',
    subject     VARCHAR(200) NOT NULL,
    body        TEXT NOT NULL,
    enabled     BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS integration_configs (
    id              VARCHAR(64) PRIMARY KEY,
    display_name    VARCHAR(120) NOT NULL,
    category        VARCHAR(48) NOT NULL,
    enabled         BOOLEAN NOT NULL DEFAULT FALSE,
    status          VARCHAR(32) NOT NULL DEFAULT 'NOT_CONFIGURED',
    endpoint_url    VARCHAR(500),
    encrypted_cred  TEXT,
    last_checked_at TIMESTAMPTZ,
    last_error      TEXT,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS security_events (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type  VARCHAR(64) NOT NULL,
    severity    VARCHAR(16) NOT NULL DEFAULT 'INFO',
    ip_address  VARCHAR(64),
    detail      TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cp_sec_events_created ON security_events(created_at DESC);

CREATE TABLE IF NOT EXISTS audit_retention_policies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_log_days      INTEGER NOT NULL DEFAULT 365,
    agent_log_days      INTEGER NOT NULL DEFAULT 90,
    security_event_days INTEGER NOT NULL DEFAULT 365,
    backup_enabled      BOOLEAN NOT NULL DEFAULT FALSE,
    backup_schedule     VARCHAR(64) DEFAULT '0 2 * * *',
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed initial RBAC roles (no default passwords or fake users)
INSERT INTO admin_roles (name, label, description, is_system) VALUES
  ('SUPER_ADMIN', 'Super Admin', 'Unrestricted CareerPilot AI control across all modules.', TRUE),
  ('ADMIN', 'Administrator', 'Operational administration excluding last Super Admin removal.', TRUE),
  ('SUPPORT_ADMIN', 'Support Admin', 'User account support and session management.', TRUE),
  ('AI_OPERATIONS_ADMIN', 'AI Operations Admin', 'AI models, prompts, agents, and automation tuning.', TRUE),
  ('READ_ONLY_ANALYST', 'Read-Only Analyst', 'Read-only access to dashboards, analytics, and audit logs.', TRUE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO admin_permissions (code, module, description) VALUES
  ('DASHBOARD_VIEW', 'DASHBOARD', 'View admin overview and operational metrics'),
  ('USER_VIEW', 'USERS', 'List and inspect user account summaries'),
  ('USER_UPDATE', 'USERS', 'Edit user roles, verification, and metadata'),
  ('USER_SUSPEND', 'USERS', 'Suspend, reactivate, block, or revoke user sessions'),
  ('ROLE_MANAGE', 'ROLES', 'Create, edit, delete roles and assign permissions'),
  ('AI_CONFIG_VIEW', 'AI', 'View AI providers, models, and budget policies'),
  ('AI_CONFIG_UPDATE', 'AI', 'Modify AI providers, models, and budget policies'),
  ('AGENT_VIEW', 'AGENTS', 'Inspect agents, runs, and execution logs'),
  ('AGENT_CONTROL', 'AGENTS', 'Start, pause, resume, stop, and configure agents'),
  ('JOB_SOURCE_VIEW', 'JOB_SOURCES', 'View job source configurations and sync logs'),
  ('JOB_SOURCE_UPDATE', 'JOB_SOURCES', 'Enable, configure, test, and sync job sources'),
  ('MATCHING_UPDATE', 'MATCHING', 'Modify matching scoring weights and thresholds'),
  ('PROMPT_UPDATE', 'PROMPTS', 'Create, version, approve, activate, and rollback prompts'),
  ('AUTOMATION_UPDATE', 'AUTOMATION', 'Update automation policies and emergency pause'),
  ('FEATURE_FLAG_UPDATE', 'FEATURES', 'Toggle and edit database-backed feature flags'),
  ('NOTIFICATION_UPDATE', 'NOTIFICATIONS', 'Configure notification channels and templates'),
  ('INTEGRATION_UPDATE', 'INTEGRATIONS', 'Configure and test external integrations'),
  ('ANALYTICS_VIEW', 'ANALYTICS', 'View platform, AI, and operational analytics'),
  ('SYSTEM_CONFIG_UPDATE', 'SYSTEM', 'Edit dynamic system settings and rollback versions'),
  ('MAINTENANCE_UPDATE', 'SYSTEM', 'Control global and scheduled maintenance mode'),
  ('SECURITY_CONFIG_UPDATE', 'SECURITY', 'Modify security policies, retention, and sessions'),
  ('AUDIT_LOG_VIEW', 'AUDIT', 'Inspect and export administrator audit logs')
ON CONFLICT (code) DO NOTHING;
