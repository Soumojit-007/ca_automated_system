-- CreateTable
CREATE TABLE `TAX_RECORDS` (
    `tax_record_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `transaction_id` INTEGER NULL,
    `created_by` INTEGER NOT NULL,
    `tax_type` ENUM('GST', 'INCOME_TAX', 'TDS', 'OTHER') NOT NULL,
    `status` ENUM('DRAFT', 'CALCULATED', 'FILED', 'AMENDED') NOT NULL DEFAULT 'DRAFT',
    `tax_period_start` DATE NOT NULL,
    `tax_period_end` DATE NOT NULL,
    `taxable_amount` DECIMAL(15, 2) NOT NULL,
    `cgst_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `sgst_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `igst_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `total_tax_amount` DECIMAL(15, 2) NOT NULL,
    `tax_rate` DECIMAL(5, 2) NULL,
    `reference_number` VARCHAR(100) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `TAX_RECORDS_client_id_tax_type_tax_period_start_tax_period_e_idx`(`client_id`, `tax_type`, `tax_period_start`, `tax_period_end`),
    INDEX `TAX_RECORDS_transaction_id_idx`(`transaction_id`),
    INDEX `TAX_RECORDS_created_by_idx`(`created_by`),
    INDEX `TAX_RECORDS_status_idx`(`status`),
    PRIMARY KEY (`tax_record_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TAX_RECORDS` ADD CONSTRAINT `TAX_RECORDS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TAX_RECORDS` ADD CONSTRAINT `TAX_RECORDS_transaction_id_fkey` FOREIGN KEY (`transaction_id`) REFERENCES `TRANSACTIONS`(`transaction_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TAX_RECORDS` ADD CONSTRAINT `TAX_RECORDS_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
