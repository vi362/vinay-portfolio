-- =============================================================================
-- CareerPilot AI — Independent PostgreSQL + pgvector Flyway Schema Blueprint
-- Version: V6 (standalone CareerPilot database — never merged with portfolio MySQL)
-- Covers: auth, RBAC, candidate/search profiles, resumes, 12 job sources,
--         jobs/matching, applications, cover letters, automation, multi-agent
--         execution logs, notifications, interviews, learning, audit logs, RAG.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Authentication & RBAC
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    full_name       VARCHAR(160) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    enabled         BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(64) NOT NULL UNIQUE,
    description VARCHAR(255)
);

CREATE TABLE permissions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(96) NOT NULL UNIQUE,
    description VARCHAR(255)
);

CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE role_permissions (
    role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked     BOOLEAN NOT NULL DEFAULT FALSE,
    replaced_by UUID REFERENCES refresh_tokens(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cp_refresh_tokens_user ON refresh_tokens(user_id);

-- 2. Candidate Profile & Preferences
CREATE TABLE candidate_profiles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    headline            VARCHAR(200),
    bio                 TEXT,
    experience_years    NUMERIC(4,1) NOT NULL DEFAULT 0,
    preferred_roles     JSONB NOT NULL DEFAULT '[]'::jsonb,
    preferred_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
    work_mode           VARCHAR(20) NOT NULL DEFAULT 'ANY',
    expected_salary_min NUMERIC(14,2),
    expected_salary_max NUMERIC(14,2),
    salary_currency     VARCHAR(8) NOT NULL DEFAULT 'INR',
    portfolio_url       VARCHAR(500),
    linkedin_url        VARCHAR(500),
    github_url          VARCHAR(500),
    operating_mode      VARCHAR(24) NOT NULL DEFAULT 'ASSISTED',
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE search_profiles (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                    VARCHAR(160) NOT NULL,
    job_titles              JSONB NOT NULL DEFAULT '[]'::jsonb,
    related_titles          JSONB NOT NULL DEFAULT '[]'::jsonb,
    skills                  JSONB NOT NULL DEFAULT '[]'::jsonb,
    experience_min_years    NUMERIC(4,1) NOT NULL DEFAULT 0,
    experience_max_years    NUMERIC(4,1) NOT NULL DEFAULT 1,
    locations               JSONB NOT NULL DEFAULT '[]'::jsonb,
    countries               JSONB NOT NULL DEFAULT '[]'::jsonb,
    remote_preferences      JSONB NOT NULL DEFAULT '[]'::jsonb,
    employment_types        JSONB NOT NULL DEFAULT '[]'::jsonb,
    salary_min              NUMERIC(14,2),
    salary_max              NUMERIC(14,2),
    salary_currency         VARCHAR(8) NOT NULL DEFAULT 'INR',
    excluded_companies      JSONB NOT NULL DEFAULT '[]'::jsonb,
    excluded_locations      JSONB NOT NULL DEFAULT '[]'::jsonb,
    min_match_score         SMALLINT NOT NULL DEFAULT 60,
    polling_frequency       VARCHAR(16) NOT NULL DEFAULT '1h',
    custom_interval_minutes INTEGER NOT NULL DEFAULT 60,
    enabled                 BOOLEAN NOT NULL DEFAULT TRUE,
    last_run_at             TIMESTAMPTZ,
    next_run_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cp_search_profiles_user ON search_profiles(user_id);

CREATE TABLE skills (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL UNIQUE,
    category    VARCHAR(64) NOT NULL DEFAULT 'Technical'
);

CREATE TABLE candidate_skills (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id        UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    proficiency     VARCHAR(32) NOT NULL DEFAULT 'INTERMEDIATE',
    years_used      NUMERIC(4,1) DEFAULT 0,
    verified        BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (user_id, skill_id)
);

CREATE TABLE education (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institution     VARCHAR(200) NOT NULL,
    degree          VARCHAR(160) NOT NULL,
    field_of_study  VARCHAR(160),
    start_date      DATE,
    end_date        DATE,
    grade           VARCHAR(40),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE experience (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company         VARCHAR(200) NOT NULL,
    role_title      VARCHAR(160) NOT NULL,
    location        VARCHAR(160),
    start_date      DATE,
    end_date        DATE,
    is_current      BOOLEAN NOT NULL DEFAULT FALSE,
    description     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    technologies    JSONB NOT NULL DEFAULT '[]'::jsonb,
    repo_url        VARCHAR(500),
    live_url        VARCHAR(500),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Resumes & Versions (private object storage keys only)
CREATE TABLE resumes (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title               VARCHAR(200) NOT NULL,
    original_filename   VARCHAR(255) NOT NULL,
    storage_key         VARCHAR(500) NOT NULL,
    mime_type           VARCHAR(120) NOT NULL,
    size_bytes          BIGINT NOT NULL,
    is_master           BOOLEAN NOT NULL DEFAULT FALSE,
    raw_text            TEXT,
    parsed_data         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cp_resumes_user ON resumes(user_id);

CREATE TABLE resume_versions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id               UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    version_number          INTEGER NOT NULL,
    target_role             VARCHAR(200),
    tailored_content        TEXT NOT NULL,
    ats_score               SMALLINT,
    ats_matched_keywords    JSONB NOT NULL DEFAULT '[]'::jsonb,
    ats_missing_keywords    JSONB NOT NULL DEFAULT '[]'::jsonb,
    review_status           VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (resume_id, version_number)
);

-- 4. Job Sources, Jobs & Explainable Matching
CREATE TABLE job_sources (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider            VARCHAR(48) NOT NULL UNIQUE,
    display_name        VARCHAR(120) NOT NULL,
    category            VARCHAR(32) NOT NULL,
    supported           BOOLEAN NOT NULL DEFAULT FALSE,
    connector_status    VARCHAR(64) NOT NULL,
    notes               TEXT
);

CREATE TABLE user_job_source_configs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_source_id   UUID NOT NULL REFERENCES job_sources(id) ON DELETE CASCADE,
    config_slug     VARCHAR(160),
    enabled         BOOLEAN NOT NULL DEFAULT FALSE,
    last_sync_at    TIMESTAMPTZ,
    last_error      TEXT,
    UNIQUE (user_id, job_source_id)
);

CREATE TABLE jobs (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    external_source         VARCHAR(64) NOT NULL,
    external_id             VARCHAR(255) NOT NULL,
    title                   VARCHAR(255) NOT NULL,
    company                 VARCHAR(200) NOT NULL,
    location                VARCHAR(200),
    work_mode               VARCHAR(20) NOT NULL DEFAULT 'ANY',
    employment_type         VARCHAR(32) NOT NULL DEFAULT 'FULL_TIME',
    experience_min_years    NUMERIC(4,1),
    experience_max_years    NUMERIC(4,1),
    salary_min              NUMERIC(14,2),
    salary_max              NUMERIC(14,2),
    salary_currency         VARCHAR(8) DEFAULT 'INR',
    description             TEXT NOT NULL,
    application_url         VARCHAR(1000) NOT NULL,
    posted_at               TIMESTAMPTZ,
    expires_at              TIMESTAMPTZ,
    saved                   BOOLEAN NOT NULL DEFAULT FALSE,
    fingerprint             VARCHAR(128) NOT NULL,
    embedding               vector(1536),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, external_source, external_id)
);
CREATE INDEX idx_cp_jobs_user_posted ON jobs(user_id, posted_at DESC);
CREATE INDEX idx_cp_jobs_fingerprint ON jobs(user_id, fingerprint);

CREATE TABLE job_skills (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    skill_id    UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    requirement VARCHAR(24) NOT NULL DEFAULT 'REQUIRED',
    UNIQUE (job_id, skill_id)
);

CREATE TABLE job_matches (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id          UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    score           SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
    matched_skills  JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_skills  JSONB NOT NULL DEFAULT '[]'::jsonb,
    explanation     JSONB NOT NULL DEFAULT '[]'::jsonb,
    role_match      BOOLEAN NOT NULL DEFAULT FALSE,
    location_match  BOOLEAN NOT NULL DEFAULT FALSE,
    work_mode_match BOOLEAN NOT NULL DEFAULT FALSE,
    experience_match BOOLEAN NOT NULL DEFAULT FALSE,
    salary_match    BOOLEAN,
    computed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, job_id)
);

-- 5. Applications, Lifecycle Events & Cover Letters
CREATE TABLE applications (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id              UUID REFERENCES jobs(id) ON DELETE SET NULL,
    job_title           VARCHAR(255) NOT NULL,
    company             VARCHAR(200) NOT NULL,
    location            VARCHAR(200),
    source              VARCHAR(64),
    application_url     VARCHAR(1000),
    status              VARCHAR(32) NOT NULL DEFAULT 'PREPARATION',
    resume_version_id   UUID REFERENCES resume_versions(id) ON DELETE SET NULL,
    match_score         SMALLINT,
    notes               TEXT,
    follow_up_date      DATE,
    applied_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, job_id)
);
CREATE INDEX idx_cp_apps_user_status ON applications(user_id, status);

CREATE TABLE application_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id  UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    status          VARCHAR(32) NOT NULL,
    note            TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cover_letters (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id              UUID REFERENCES jobs(id) ON DELETE SET NULL,
    application_id      UUID REFERENCES applications(id) ON DELETE SET NULL,
    resume_version_id   UUID REFERENCES resume_versions(id) ON DELETE SET NULL,
    title               VARCHAR(200) NOT NULL,
    content             TEXT NOT NULL,
    review_status       VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Automation, Multi-Agent Orchestration & RAG Chunks
CREATE TABLE automation_rules (
    user_id                             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    mode                                VARCHAR(24) NOT NULL DEFAULT 'ASSISTED',
    daily_application_limit             SMALLINT NOT NULL DEFAULT 5,
    min_match_score_required            SMALLINT NOT NULL DEFAULT 75,
    pause_all                           BOOLEAN NOT NULL DEFAULT FALSE,
    require_manual_approval_external    BOOLEAN NOT NULL DEFAULT TRUE,
    block_duplicate_applications        BOOLEAN NOT NULL DEFAULT TRUE,
    excluded_companies                  JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at                          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE agent_runs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id        VARCHAR(64) NOT NULL,
    agent_name      VARCHAR(160) NOT NULL,
    status          VARCHAR(24) NOT NULL,
    summary         TEXT NOT NULL,
    duration_ms     INTEGER NOT NULL DEFAULT 0,
    tokens_used     INTEGER,
    estimated_cost  NUMERIC(10,6),
    error_message   TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cp_agent_runs_user ON agent_runs(user_id, created_at DESC);

CREATE TABLE agent_tasks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_run_id    UUID NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_type       VARCHAR(64) NOT NULL,
    input_payload   JSONB NOT NULL DEFAULT '{}'::jsonb,
    output_payload  JSONB NOT NULL DEFAULT '{}'::jsonb,
    status          VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

CREATE TABLE knowledge_chunks (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_type VARCHAR(48) NOT NULL,
    source_id   UUID,
    content     TEXT NOT NULL,
    metadata    JSONB NOT NULL DEFAULT '{}'::jsonb,
    embedding   vector(1536),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cp_knowledge_user ON knowledge_chunks(user_id, source_type);

-- 7. Notifications, Interviews, Learning & Audit Logs
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category        VARCHAR(32) NOT NULL,
    title           VARCHAR(200) NOT NULL,
    message         TEXT NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    related_path    VARCHAR(255),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cp_notif_user ON notifications(user_id, is_read, created_at DESC);

CREATE TABLE interviews (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    application_id      UUID REFERENCES applications(id) ON DELETE SET NULL,
    company             VARCHAR(200) NOT NULL,
    role                VARCHAR(200) NOT NULL,
    round               VARCHAR(120) NOT NULL,
    scheduled_at        TIMESTAMPTZ NOT NULL,
    duration_minutes    SMALLINT NOT NULL DEFAULT 60,
    meeting_url         VARCHAR(500),
    status              VARCHAR(24) NOT NULL DEFAULT 'SCHEDULED',
    prep_notes          TEXT,
    questions           JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE learning_roadmaps (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_name      VARCHAR(120) NOT NULL,
    category        VARCHAR(64) NOT NULL DEFAULT 'Technical',
    priority        VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
    status          VARCHAR(24) NOT NULL DEFAULT 'NOT_STARTED',
    progress        SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    target_date     DATE,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE learning_progress (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    roadmap_id      UUID NOT NULL REFERENCES learning_roadmaps(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    milestone       VARCHAR(255) NOT NULL,
    completed       BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(96) NOT NULL,
    target      VARCHAR(200),
    outcome     VARCHAR(24) NOT NULL,
    detail      TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cp_audit_user ON audit_logs(user_id, created_at DESC);

-- Seed supported job source catalog (no fabricated jobs)
INSERT INTO job_sources (provider, display_name, category, supported, connector_status, notes) VALUES
  ('company_pages', 'Company Career Pages', 'DIRECT', FALSE, 'Planned Connector', 'Direct company ATS links and user imports.'),
  ('greenhouse', 'Greenhouse ATS', 'ATS_FEED', TRUE, 'Public Board API Ready', 'Official public board API.'),
  ('lever', 'Lever ATS', 'ATS_FEED', TRUE, 'Public Postings API Ready', 'Official public postings API.'),
  ('ashby', 'Ashby ATS', 'ATS_FEED', FALSE, 'Planned Connector', 'Official public API integration pending.'),
  ('naukri', 'Naukri Job Alerts', 'JOB_BOARD', FALSE, 'API Credentials Required', 'Authorized alerts/API only.'),
  ('linkedin', 'LinkedIn Job Alerts', 'JOB_BOARD', FALSE, 'Official Access Required', 'Authorized integration or alert import only.'),
  ('indeed', 'Indeed Publisher API', 'JOB_BOARD', FALSE, 'API Credentials Required', 'Official partner API required.'),
  ('wellfound', 'Wellfound', 'JOB_BOARD', FALSE, 'Coming Soon', 'Authorized feed pending.'),
  ('foundit', 'Foundit', 'JOB_BOARD', FALSE, 'Coming Soon', 'Authorized feed pending.'),
  ('instahyre', 'Instahyre', 'JOB_BOARD', FALSE, 'Coming Soon', 'Authorized feed pending.'),
  ('cutshort', 'Cutshort', 'JOB_BOARD', FALSE, 'Coming Soon', 'Authorized feed pending.'),
  ('internshala', 'Internshala', 'JOB_BOARD', FALSE, 'Coming Soon', 'Authorized feed pending.')
ON CONFLICT (provider) DO NOTHING;

INSERT INTO roles (name, description) VALUES
  ('USER', 'Standard CareerPilot AI candidate user'),
  ('ADMIN', 'CareerPilot AI system administrator')
ON CONFLICT (name) DO NOTHING;
