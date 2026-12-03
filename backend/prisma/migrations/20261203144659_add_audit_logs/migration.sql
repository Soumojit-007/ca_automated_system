-- CreateTable
CREATE TABLE `AUDIT_LOGS` (
    `audit_log_id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NULL,
    `action` VARCHAR(100) NOT NULL,
    `entity_type` VARCHAR(100) NOT NULL,
    `entity_id` VARCHAR(100) NOT NULL,
    `old_values` JSON NULL,
    `new_values` JSON NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_agent` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AUDIT_LOGS_user_id_created_at_idx`(`user_id`, `created_at`),
    INDEX `AUDIT_LOGS_entity_type_entity_id_idx`(`entity_type`, `entity_id`),
    INDEX `AUDIT_LOGS_action_created_at_idx`(`action`, `created_at`),
    INDEX `AUDIT_LOGS_created_at_idx`(`created_at`),
    PRIMARY KEY (`audit_log_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AUDIT_LOGS` ADD CONSTRAINT `AUDIT_LOGS_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `USERS`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;
