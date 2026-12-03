-- CreateTable
CREATE TABLE `BANK_ACCOUNTS` (
    `bank_account_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `bank_name` VARCHAR(150) NOT NULL,
    `account_holder_name` VARCHAR(191) NOT NULL,
    `account_number_encrypted` VARCHAR(500) NOT NULL,
    `ifsc_code` VARCHAR(11) NULL,
    `branch_name` VARCHAR(150) NULL,
    `account_type` VARCHAR(50) NULL,
    `currency` CHAR(3) NOT NULL DEFAULT 'INR',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `BANK_ACCOUNTS_client_id_is_active_idx`(`client_id`, `is_active`),
    PRIMARY KEY (`bank_account_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BANK_TRANSACTIONS` (
    `bank_transaction_id` INTEGER NOT NULL AUTO_INCREMENT,
    `bank_account_id` INTEGER NOT NULL,
    `imported_by` INTEGER NULL,
    `bank_reference` VARCHAR(191) NULL,
    `description` TEXT NOT NULL,
    `transaction_type` ENUM('DEBIT', 'CREDIT') NOT NULL,
    `amount` DECIMAL(15, 2) NOT NULL,
    `balance_after_transaction` DECIMAL(15, 2) NULL,
    `transaction_date` DATETIME(3) NOT NULL,
    `imported_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `BANK_TRANSACTIONS_bank_account_id_transaction_date_idx`(`bank_account_id`, `transaction_date`),
    INDEX `BANK_TRANSACTIONS_imported_by_idx`(`imported_by`),
    UNIQUE INDEX `BANK_TRANSACTIONS_bank_account_id_bank_reference_key`(`bank_account_id`, `bank_reference`),
    PRIMARY KEY (`bank_transaction_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BANK_ACCOUNTS` ADD CONSTRAINT `BANK_ACCOUNTS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BANK_TRANSACTIONS` ADD CONSTRAINT `BANK_TRANSACTIONS_bank_account_id_fkey` FOREIGN KEY (`bank_account_id`) REFERENCES `BANK_ACCOUNTS`(`bank_account_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BANK_TRANSACTIONS` ADD CONSTRAINT `BANK_TRANSACTIONS_imported_by_fkey` FOREIGN KEY (`imported_by`) REFERENCES `USERS`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;
