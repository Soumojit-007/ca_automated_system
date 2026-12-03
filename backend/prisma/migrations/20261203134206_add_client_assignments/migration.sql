-- CreateTable
CREATE TABLE `CLIENT_ASSIGNMENTS` (
    `assignment_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `assigned_by` INTEGER NOT NULL,
    `assignment_role` ENUM('CA', 'ACCOUNTANT') NOT NULL,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ended_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `CLIENT_ASSIGNMENTS_client_id_is_active_idx`(`client_id`, `is_active`),
    INDEX `CLIENT_ASSIGNMENTS_user_id_is_active_idx`(`user_id`, `is_active`),
    INDEX `CLIENT_ASSIGNMENTS_assigned_by_idx`(`assigned_by`),
    PRIMARY KEY (`assignment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CLIENT_ASSIGNMENTS` ADD CONSTRAINT `CLIENT_ASSIGNMENTS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CLIENT_ASSIGNMENTS` ADD CONSTRAINT `CLIENT_ASSIGNMENTS_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CLIENT_ASSIGNMENTS` ADD CONSTRAINT `CLIENT_ASSIGNMENTS_assigned_by_fkey` FOREIGN KEY (`assigned_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
