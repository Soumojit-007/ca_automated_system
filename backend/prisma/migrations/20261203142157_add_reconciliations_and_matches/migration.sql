-- CreateTable
CREATE TABLE `RECONCILIATIONS` (
    `reconciliation_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `bank_account_id` INTEGER NOT NULL,
    `created_by` INTEGER NOT NULL,
    `period_start` DATE NOT NULL,
    `period_end` DATE NOT NULL,
    `opening_balance` DECIMAL(15, 2) NOT NULL,
    `closing_balance` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('IN_PROGRESS', 'COMPLETED', 'REVIEW_REQUIRED') NOT NULL DEFAULT 'IN_PROGRESS',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `RECONCILIATIONS_client_id_period_start_period_end_idx`(`client_id`, `period_start`, `period_end`),
    INDEX `RECONCILIATIONS_bank_account_id_status_idx`(`bank_account_id`, `status`),
    INDEX `RECONCILIATIONS_created_by_idx`(`created_by`),
    PRIMARY KEY (`reconciliation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RECONCILIATION_MATCHES` (
    `match_id` INTEGER NOT NULL AUTO_INCREMENT,
    `reconciliation_id` INTEGER NOT NULL,
    `bank_transaction_id` INTEGER NOT NULL,
    `transaction_id` INTEGER NULL,
    `matched_amount` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('MATCHED', 'PARTIALLY_MATCHED', 'UNMATCHED', 'DISPUTED') NOT NULL DEFAULT 'MATCHED',
    `notes` TEXT NULL,
    `matched_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RECONCILIATION_MATCHES_bank_transaction_id_idx`(`bank_transaction_id`),
    INDEX `RECONCILIATION_MATCHES_transaction_id_idx`(`transaction_id`),
    INDEX `RECONCILIATION_MATCHES_reconciliation_id_status_idx`(`reconciliation_id`, `status`),
    UNIQUE INDEX `RECONCILIATION_MATCHES_reconciliation_id_bank_transaction_id_key`(`reconciliation_id`, `bank_transaction_id`, `transaction_id`),
    PRIMARY KEY (`match_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `RECONCILIATIONS` ADD CONSTRAINT `RECONCILIATIONS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RECONCILIATIONS` ADD CONSTRAINT `RECONCILIATIONS_bank_account_id_fkey` FOREIGN KEY (`bank_account_id`) REFERENCES `BANK_ACCOUNTS`(`bank_account_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RECONCILIATIONS` ADD CONSTRAINT `RECONCILIATIONS_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RECONCILIATION_MATCHES` ADD CONSTRAINT `RECONCILIATION_MATCHES_reconciliation_id_fkey` FOREIGN KEY (`reconciliation_id`) REFERENCES `RECONCILIATIONS`(`reconciliation_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RECONCILIATION_MATCHES` ADD CONSTRAINT `RECONCILIATION_MATCHES_bank_transaction_id_fkey` FOREIGN KEY (`bank_transaction_id`) REFERENCES `BANK_TRANSACTIONS`(`bank_transaction_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RECONCILIATION_MATCHES` ADD CONSTRAINT `RECONCILIATION_MATCHES_transaction_id_fkey` FOREIGN KEY (`transaction_id`) REFERENCES `TRANSACTIONS`(`transaction_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
