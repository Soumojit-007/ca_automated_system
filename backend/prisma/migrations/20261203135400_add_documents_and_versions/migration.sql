-- CreateTable
CREATE TABLE `DOCUMENTS` (
    `document_id` INTEGER NOT NULL AUTO_INCREMENT,
    `client_id` INTEGER NOT NULL,
    `uploaded_by` INTEGER NOT NULL,
    `document_name` VARCHAR(191) NOT NULL,
    `document_type` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `status` ENUM('UPLOADED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'ARCHIVED') NOT NULL DEFAULT 'UPLOADED',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `DOCUMENTS_client_id_status_idx`(`client_id`, `status`),
    INDEX `DOCUMENTS_uploaded_by_idx`(`uploaded_by`),
    PRIMARY KEY (`document_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DOCUMENT_VERSIONS` (
    `version_id` INTEGER NOT NULL AUTO_INCREMENT,
    `document_id` INTEGER NOT NULL,
    `uploaded_by` INTEGER NOT NULL,
    `version_number` INTEGER NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size` BIGINT NOT NULL,
    `change_note` TEXT NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `DOCUMENT_VERSIONS_storage_key_key`(`storage_key`),
    INDEX `DOCUMENT_VERSIONS_uploaded_by_idx`(`uploaded_by`),
    UNIQUE INDEX `DOCUMENT_VERSIONS_document_id_version_number_key`(`document_id`, `version_number`),
    PRIMARY KEY (`version_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `DOCUMENTS` ADD CONSTRAINT `DOCUMENTS_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `CLIENTS`(`client_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DOCUMENTS` ADD CONSTRAINT `DOCUMENTS_uploaded_by_fkey` FOREIGN KEY (`uploaded_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DOCUMENT_VERSIONS` ADD CONSTRAINT `DOCUMENT_VERSIONS_document_id_fkey` FOREIGN KEY (`document_id`) REFERENCES `DOCUMENTS`(`document_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DOCUMENT_VERSIONS` ADD CONSTRAINT `DOCUMENT_VERSIONS_uploaded_by_fkey` FOREIGN KEY (`uploaded_by`) REFERENCES `USERS`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
