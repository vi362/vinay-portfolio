-- Flyway Migration V2: LeetCode Profile & Synchronization History
-- Database: vinay_portfolio (MySQL 8+)

CREATE TABLE IF NOT EXISTS leetcode_profiles (
    id VARCHAR(64) PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    profile_url VARCHAR(500) NOT NULL,
    total_solved INT UNSIGNED NOT NULL DEFAULT 0,
    easy_solved INT UNSIGNED NOT NULL DEFAULT 0,
    medium_solved INT UNSIGNED NOT NULL DEFAULT 0,
    hard_solved INT UNSIGNED NOT NULL DEFAULT 0,
    contest_rating DECIMAL(8, 2) NULL,
    global_ranking INT UNSIGNED NULL,
    top_percentage DECIMAL(6, 2) NULL,
    attended_contests INT UNSIGNED NOT NULL DEFAULT 0,
    max_streak INT UNSIGNED NOT NULL DEFAULT 0,
    active_days INT UNSIGNED NOT NULL DEFAULT 0,
    reputation INT NOT NULL DEFAULT 0,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    auto_sync_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    sync_interval_minutes INT UNSIGNED NOT NULL DEFAULT 360,
    last_synced_at TIMESTAMP NULL,
    last_sync_status ENUM('NEVER', 'SUCCESS', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'NEVER',
    last_sync_error TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_leetcode_enabled (enabled),
    INDEX idx_leetcode_auto_sync (auto_sync_enabled, last_synced_at),
    CONSTRAINT chk_leetcode_interval CHECK (sync_interval_minutes >= 15 AND sync_interval_minutes <= 10080)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS leetcode_sync_logs (
    id VARCHAR(64) PRIMARY KEY,
    profile_id VARCHAR(64) NOT NULL,
    trigger_type ENUM('MANUAL', 'SCHEDULED') NOT NULL,
    status ENUM('SUCCESS', 'PARTIAL', 'FAILED', 'SKIPPED') NOT NULL,
    message VARCHAR(500) NOT NULL,
    error_details TEXT NULL,
    total_solved_snapshot INT UNSIGNED NULL,
    contest_rating_snapshot DECIMAL(8, 2) NULL,
    global_ranking_snapshot INT UNSIGNED NULL,
    duration_ms INT UNSIGNED NULL,
    synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_leetcode_sync_profile
        FOREIGN KEY (profile_id) REFERENCES leetcode_profiles (id)
        ON DELETE CASCADE,
    INDEX idx_leetcode_sync_profile_time (profile_id, synced_at DESC),
    INDEX idx_leetcode_sync_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO leetcode_profiles (
    id,
    username,
    profile_url,
    total_solved,
    easy_solved,
    medium_solved,
    hard_solved,
    contest_rating,
    global_ranking,
    top_percentage,
    attended_contests,
    max_streak,
    active_days,
    reputation,
    enabled,
    auto_sync_enabled,
    sync_interval_minutes,
    last_sync_status
) VALUES (
    'leetcode-primary',
    'Vinay7221',
    'https://leetcode.com/u/Vinay7221/',
    0,
    0,
    0,
    0,
    NULL,
    5000001,
    NULL,
    0,
    0,
    0,
    0,
    TRUE,
    TRUE,
    360,
    'NEVER'
)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;
