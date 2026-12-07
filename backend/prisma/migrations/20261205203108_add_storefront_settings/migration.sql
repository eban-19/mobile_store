-- CreateTable
CREATE TABLE `StorefrontSettings` (
    `setting_id` BIGINT NOT NULL AUTO_INCREMENT,
    `hero_badge` VARCHAR(120) NOT NULL,
    `hero_title` VARCHAR(255) NOT NULL,
    `hero_subtitle` TEXT NOT NULL,
    `primary_cta_label` VARCHAR(60) NOT NULL,
    `primary_cta_href` VARCHAR(255) NOT NULL,
    `secondary_cta_label` VARCHAR(60) NULL,
    `secondary_cta_href` VARCHAR(255) NULL,
    `hero_visual_mode` ENUM('PROCEDURAL_3D', 'CUSTOM_MODEL_3D', 'IMAGE', 'NONE') NOT NULL DEFAULT 'PROCEDURAL_3D',
    `hero_model_url` VARCHAR(500) NULL,
    `hero_image_url` VARCHAR(500) NULL,
    `background_theme` ENUM('AURORA_BLUE', 'EMERALD_TECH', 'SUNSET_GOLD', 'MIDNIGHT_PURPLE') NOT NULL DEFAULT 'AURORA_BLUE',
    `enable_particles` BOOLEAN NOT NULL DEFAULT true,
    `scroll_rotation_speed` DECIMAL(4, 2) NOT NULL DEFAULT 1.45,
    `updated_by` BIGINT NULL,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`setting_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `StorefrontSettings` ADD CONSTRAINT `StorefrontSettings_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;
