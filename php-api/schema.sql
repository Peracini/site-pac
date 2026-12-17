-- Execute este arquivo no cPanel → phpMyAdmin → Importar
-- Cria as tabelas do blog e documentos PAC Advogados

CREATE TABLE IF NOT EXISTS `posts` (
  `id`               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `slug`             VARCHAR(255)  NOT NULL UNIQUE,
  `title`            VARCHAR(500)  NOT NULL,
  `category`         VARCHAR(100)  NOT NULL DEFAULT '',
  `excerpt`          TEXT,
  `body`             LONGTEXT      NOT NULL,
  `date`             DATE          NOT NULL,
  `read_time`        VARCHAR(20)   NOT NULL DEFAULT '5 min',
  `meta_description` TEXT,
  `published`        TINYINT(1)    NOT NULL DEFAULT 1,
  `created_at`       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_category`  (`category`),
  INDEX `idx_published` (`published`),
  INDEX `idx_date`      (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `page_views` (
  `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `page`       VARCHAR(255)  NOT NULL,
  `title`      VARCHAR(255)  NOT NULL DEFAULT '',
  `referrer`   VARCHAR(500)  NOT NULL DEFAULT '',
  `device`     VARCHAR(20)   NOT NULL DEFAULT 'desktop',
  `browser`    VARCHAR(50)   NOT NULL DEFAULT '',
  `ip_hash`    VARCHAR(32)   NOT NULL DEFAULT '',
  `created_at` TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_page`    (`page`),
  INDEX `idx_date`    (`created_at`),
  INDEX `idx_ip_hash` (`ip_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documents` (
  `id`          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `slug`        VARCHAR(255)  NOT NULL UNIQUE,
  `titulo`      VARCHAR(500)  NOT NULL,
  `tipo`        ENUM('html','pdf') NOT NULL DEFAULT 'pdf',
  `filename`    VARCHAR(255)  NOT NULL,
  `descricao`   TEXT,
  `gate`        TINYINT(1)    NOT NULL DEFAULT 0,
  `created_by`  VARCHAR(200)  NOT NULL DEFAULT '',
  `created_at`  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `leads` (
  `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `nome`       VARCHAR(200) NOT NULL,
  `empresa`    VARCHAR(200) NOT NULL DEFAULT '',
  `email`      VARCHAR(200) NOT NULL,
  `telefone`   VARCHAR(40)  NOT NULL DEFAULT '',
  `origem`     VARCHAR(200) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_email` (`email`),
  INDEX `idx_date`  (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estas tabelas também são criadas automaticamente pela API, no primeiro acesso.

CREATE TABLE IF NOT EXISTS `users` (
  `id`            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `nome`          VARCHAR(200) NOT NULL,
  `email`         VARCHAR(200) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role`          ENUM('admin','member') NOT NULL DEFAULT 'member',
  `active`        TINYINT(1) NOT NULL DEFAULT 1,
  `last_login`    TIMESTAMP NULL DEFAULT NULL,
  `created_at`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `doc_events` (
  `id`         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `doc_id`     INT UNSIGNED NOT NULL,
  `event`      ENUM('view','open','download') NOT NULL,
  `canal`      VARCHAR(60)  NOT NULL DEFAULT '',
  `referrer`   VARCHAR(500) NOT NULL DEFAULT '',
  `device`     VARCHAR(20)  NOT NULL DEFAULT 'desktop',
  `browser`    VARCHAR(50)  NOT NULL DEFAULT '',
  `ip_hash`    VARCHAR(32)  NOT NULL DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_doc_date` (`doc_id`, `created_at`),
  INDEX `idx_doc_event` (`doc_id`, `event`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
