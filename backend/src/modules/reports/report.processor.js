
import { createReportProcessor } from "../../workers/report.worker.js";

import { generateReport } from "./report.generator.js";
import { updateReportStatus } from "./report.service.js";

import { storeGeneratedReport } from "../../storage/file.service.js";

import logger from "../../utils/logger.js";

const storeReport = async ({
  buffer,
  fileFormat,
}) => {
  return storeGeneratedReport({
    buffer,
    fileFormat,
  });
};

export const processReportJob = createReportProcessor({
  generateReport,
  storeReport,
  updateReportStatus,
});

logger.info("Report processor initialized.");
