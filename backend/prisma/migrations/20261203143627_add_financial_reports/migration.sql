-- CreateTable
CREATE TABLE `FINANCIAL_REPORTS` (
    `report_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `generated_by` INTEGER NOT NULL,
    `report_type` ENUM('PROFIT_AND_LOSS', 'BALANCE_SHEET', 'CASH_FLOW', 'TRIAL_BALANCE', 'GENERAL_LEDGER') NOT NULL,
    `status` ENUM('GENERATING', 'GENERATED', 'FAILED') NOT NULL DEFAULT 'GENERATING',
    `period_start` DATE NOT NULL,
    `period_end` DATE NOT NULL,
    `storage_key` VARCHAR(500) NULL,
    `file_format` VARCHAR(20) NULL,
    `failure_reason` TEXT NULL,
    `generated_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `FINANCIAL_REPORTS_client_id_report_type_period_start_period__idx`(`client_id`, `report_type`, `period_start`, `period_end`),
    INDEX `FINANCIAL_REPORTS_generated_by_idx`(`generated_by`),
    INDEX `FINANCIAL_REPORTS_status_idx`(`status`),
    PRIMARY KEY (`report_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FINANCIAL_REPORTS` ADD CONSTRAINT `FINANCIAL_REPORTS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FINANCIAL_REPORTS` ADD CONSTRAINT `FINANCIAL_REPORTS_generated_by_fkey` FOREIGN KEY (`generated_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
