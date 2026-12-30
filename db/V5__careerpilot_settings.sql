-- Flyway Migration V5: CareerPilot AI Hidden Application Settings (Portfolio DB only)
-- Keeps CareerPilot AI user records, auth, jobs, and documents strictly separated
-- in CareerPilot AI's own PostgreSQL database.

CREATE TABLE IF NOT EXISTS careerpilot_settings (
    id                  VARCHAR(64) PRIMARY KEY,
    enabled             BOOLEAN NOT NULL DEFAULT TRUE,
    allow_direct_access BOOLEAN NOT NULL DEFAULT TRUE,
    open_in_new_tab     BOOLEAN NOT NULL DEFAULT FALSE,
    maintenance_mode    BOOLEAN NOT NULL DEFAULT FALSE,
    disabled_message    TEXT NOT NULL,
    maintenance_message TEXT NOT NULL,
    application_url     VARCHAR(512) NOT NULL DEFAULT '/careerpilot',
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO careerpilot_settings (
    id, enabled, allow_direct_access, open_in_new_tab, maintenance_mode,
    disabled_message, maintenance_message, application_url
) VALUES (
    'careerpilot-settings-primary',
    TRUE,
    TRUE,
    FALSE,
    FALSE,
    'CareerPilot AI is currently disabled by the administrator. Please check back later.',
    'CareerPilot AI is undergoing scheduled maintenance. Service will resume shortly.',
    '/careerpilot'
) ON DUPLICATE KEY UPDATE id = VALUES(id);
