-- CreateTable
CREATE TABLE `TRANSACTIONS` (
    `transaction_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `created_by` INTEGER NOT NULL,
    `transaction_type` ENUM('INCOME', 'EXPENSE', 'TRANSFER', 'ADJUSTMENT') NOT NULL,
    `status` ENUM('DRAFT', 'POSTED', 'VOID') NOT NULL DEFAULT 'DRAFT',
    `reference_number` VARCHAR(100) NULL,
    `description` TEXT NOT NULL,
    `category` VARCHAR(100) NULL,
    `amount` DECIMAL(15, 2) NOT NULL,
    `tax_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `currency` CHAR(3) NOT NULL DEFAULT 'INR',
    `transaction_date` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `TRANSACTIONS_client_id_transaction_date_idx`(`client_id`, `transaction_date`),
    INDEX `TRANSACTIONS_client_id_status_idx`(`client_id`, `status`),
    INDEX `TRANSACTIONS_created_by_idx`(`created_by`),
    INDEX `TRANSACTIONS_transaction_type_idx`(`transaction_type`),
    PRIMARY KEY (`transaction_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TRANSACTIONS` ADD CONSTRAINT `TRANSACTIONS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TRANSACTIONS` ADD CONSTRAINT `TRANSACTIONS_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
