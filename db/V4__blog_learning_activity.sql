-- ============================================================================
-- Flyway Migration V4: Blog, Learning Journey, Skills Roadmap & Developer Updates
-- Target Database: MySQL 8.0+
-- ============================================================================

CREATE TABLE IF NOT EXISTS blog_posts (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(180) NOT NULL UNIQUE,
    title VARCHAR(220) NOT NULL,
    excerpt TEXT NULL,
    content LONGTEXT NOT NULL,
    cover_image_url VARCHAR(600) NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'General',
    tags_json JSON NULL,
    seo_title VARCHAR(220) NULL,
    seo_description VARCHAR(320) NULL,
    status ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    published_at DATETIME NULL,
    reading_time_minutes INT NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_blog_status_published (status, published_at DESC),
    INDEX idx_blog_category (category),
    INDEX idx_blog_featured (featured)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS learning_entries (
    id VARCHAR(64) PRIMARY KEY,
    day_number INT NOT NULL,
    learning_date DATE NOT NULL,
    title VARCHAR(220) NOT NULL,
    technology VARCHAR(120) NOT NULL,
    topics_json JSON NULL,
    notes LONGTEXT NULL,
    code_example LONGTEXT NULL,
    code_language VARCHAR(40) NOT NULL DEFAULT 'java',
    what_i_learned TEXT NULL,
    challenges TEXT NULL,
    resources_json JSON NULL,
    attachments_json JSON NULL,
    status ENUM('PLANNED', 'IN_PROGRESS', 'COMPLETED') NOT NULL DEFAULT 'COMPLETED',
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_learning_date (learning_date DESC),
    INDEX idx_learning_day (day_number DESC),
    INDEX idx_learning_technology (technology),
    INDEX idx_learning_status (status, published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS roadmap_items (
    id VARCHAR(64) PRIMARY KEY,
    technology VARCHAR(120) NOT NULL,
    category VARCHAR(100) NOT NULL,
    status ENUM('PLANNED', 'CURRENTLY_LEARNING', 'COMPLETED') NOT NULL DEFAULT 'PLANNED',
    progress INT NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    goal TEXT NULL,
    milestones_json JSON NULL,
    target_date DATE NULL,
    display_order INT NOT NULL DEFAULT 0,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_roadmap_status (status, published),
    INDEX idx_roadmap_category (category),
    INDEX idx_roadmap_order (display_order ASC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS developer_updates (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(220) NOT NULL,
    category ENUM(
        'PROJECT_UPDATE',
        'ACHIEVEMENT',
        'CERTIFICATION',
        'CODING_MILESTONE',
        'TECHNICAL_DISCOVERY',
        'GENERAL'
    ) NOT NULL DEFAULT 'GENERAL',
    summary TEXT NOT NULL,
    update_date DATE NOT NULL,
    image_url VARCHAR(600) NULL,
    external_url VARCHAR(600) NULL,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_updates_date (update_date DESC),
    INDEX idx_updates_category (category, published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
