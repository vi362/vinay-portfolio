-- Flyway Migration V3: Admin-Controlled Animation Settings
-- Database: vinay_portfolio (MySQL 8+)

CREATE TABLE IF NOT EXISTS animation_settings (
    id VARCHAR(64) PRIMARY KEY,
    preset ENUM('MINIMAL', 'PROFESSIONAL', 'DYNAMIC', 'CUSTOM') NOT NULL DEFAULT 'PROFESSIONAL',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    entrance_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    scroll_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    hover_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    page_transitions_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    count_up_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    charts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    navigation_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    images_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS animation_section_settings (
    id VARCHAR(64) PRIMARY KEY,
    animation_settings_id VARCHAR(64) NOT NULL,
    section_key ENUM(
        'hero', 'about', 'skills', 'projects', 'experience',
        'education', 'leetcode', 'certificates', 'contact', 'footer'
    ) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    animation_type ENUM(
        'none', 'fade-in', 'fade-up', 'fade-down', 'fade-left',
        'fade-right', 'scale-in', 'stagger-reveal', 'slide-reveal'
    ) NOT NULL DEFAULT 'fade-up',
    duration_ms INT UNSIGNED NOT NULL DEFAULT 500,
    delay_ms INT UNSIGNED NOT NULL DEFAULT 0,
    stagger_ms INT UNSIGNED NOT NULL DEFAULT 45,
    trigger_mode ENUM('viewport', 'load') NOT NULL DEFAULT 'viewport',
    intensity ENUM('subtle', 'balanced', 'expressive') NOT NULL DEFAULT 'subtle',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_animation_section (animation_settings_id, section_key),
    CONSTRAINT fk_animation_section_parent
        FOREIGN KEY (animation_settings_id) REFERENCES animation_settings (id)
        ON DELETE CASCADE,
    CONSTRAINT chk_anim_duration CHECK (duration_ms <= 1500),
    CONSTRAINT chk_anim_delay CHECK (delay_ms <= 1200),
    CONSTRAINT chk_anim_stagger CHECK (stagger_ms <= 300)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO animation_settings (
    id, preset, enabled, entrance_enabled, scroll_enabled, hover_enabled,
    page_transitions_enabled, count_up_enabled, charts_enabled,
    navigation_enabled, images_enabled
) VALUES (
    'animation-primary', 'PROFESSIONAL', TRUE, TRUE, TRUE, TRUE,
    TRUE, TRUE, TRUE, TRUE, TRUE
)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

INSERT INTO animation_section_settings (
    id, animation_settings_id, section_key, enabled, animation_type,
    duration_ms, delay_ms, stagger_ms, trigger_mode, intensity
) VALUES
    ('anim-sec-hero', 'animation-primary', 'hero', TRUE, 'fade-up', 500, 0, 55, 'load', 'balanced'),
    ('anim-sec-about', 'animation-primary', 'about', TRUE, 'fade-up', 520, 0, 40, 'viewport', 'subtle'),
    ('anim-sec-skills', 'animation-primary', 'skills', TRUE, 'stagger-reveal', 480, 0, 35, 'viewport', 'subtle'),
    ('anim-sec-projects', 'animation-primary', 'projects', TRUE, 'fade-up', 500, 0, 50, 'viewport', 'balanced'),
    ('anim-sec-experience', 'animation-primary', 'experience', TRUE, 'fade-up', 520, 0, 55, 'viewport', 'subtle'),
    ('anim-sec-education', 'animation-primary', 'education', TRUE, 'fade-up', 480, 0, 45, 'viewport', 'subtle'),
    ('anim-sec-leetcode', 'animation-primary', 'leetcode', TRUE, 'fade-up', 500, 0, 45, 'viewport', 'balanced'),
    ('anim-sec-certificates', 'animation-primary', 'certificates', TRUE, 'fade-up', 480, 0, 45, 'viewport', 'subtle'),
    ('anim-sec-contact', 'animation-primary', 'contact', TRUE, 'fade-up', 500, 0, 40, 'viewport', 'subtle'),
    ('anim-sec-footer', 'animation-primary', 'footer', TRUE, 'fade-in', 420, 0, 20, 'viewport', 'subtle')
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;
