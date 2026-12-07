
import { createNotificationProcessor } from "../../workers/notification.worker.js";

import { sendEmail } from "../../integrations/notifications/email.service.js";
import { sendSms } from "../../integrations/notifications/sms.service.js";

export const processNotificationJob = createNotificationProcessor({
  sendEmail,
  sendSms,
});
logger.info("Notification processor initialized.");