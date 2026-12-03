-- CreateTable
CREATE TABLE `FILINGS` (
    `filing_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `created_by` INTEGER NOT NULL,
    `filing_type` ENUM('GSTR1', 'GSTR3B', 'INCOME_TAX_RETURN', 'TDS_RETURN', 'OTHER') NOT NULL,
    `status` ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'SUBMITTED', 'ACKNOWLEDGED', 'FAILED') NOT NULL DEFAULT 'DRAFT',
    `period_start` DATE NOT NULL,
    `period_end` DATE NOT NULL,
    `due_date` DATE NULL,
    `acknowledgement_number` VARCHAR(191) NULL,
    `submitted_at` DATETIME(3) NULL,
    `acknowledged_at` DATETIME(3) NULL,
    `storage_key` VARCHAR(500) NULL,
    `remarks` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `FILINGS_client_id_filing_type_period_start_period_end_idx`(`client_id`, `filing_type`, `period_start`, `period_end`),
    INDEX `FILINGS_created_by_idx`(`created_by`),
    INDEX `FILINGS_status_due_date_idx`(`status`, `due_date`),
    PRIMARY KEY (`filing_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `APPROVALS` (
    `approval_id` INTEGER NOT NULL AUTO_INCREMENT,
    `filing_id` INTEGER NOT NULL,
    `requested_by` INTEGER NOT NULL,
    `reviewed_by` INTEGER NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `request_comments` TEXT NULL,
    `review_comments` TEXT NULL,
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewed_at` DATETIME(3) NULL,

    INDEX `APPROVALS_filing_id_status_idx`(`filing_id`, `status`),
    INDEX `APPROVALS_requested_by_idx`(`requested_by`),
    INDEX `APPROVALS_reviewed_by_idx`(`reviewed_by`),
    PRIMARY KEY (`approval_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FILINGS` ADD CONSTRAINT `FILINGS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FILINGS` ADD CONSTRAINT `FILINGS_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `APPROVALS` ADD CONSTRAINT `APPROVALS_filing_id_fkey` FOREIGN KEY (`filing_id`) REFERENCES `FILINGS`(`filing_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `APPROVALS` ADD CONSTRAINT `APPROVALS_requested_by_fkey` FOREIGN KEY (`requested_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `APPROVALS` ADD CONSTRAINT `APPROVALS_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
