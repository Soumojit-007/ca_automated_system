
import express from "express";
import cors from "cors";

import environment from "./config/environment.js";

// Middleware
import requestLogger from "./middleware/requestLogger.js";
import errorHandler from "./middleware/errorHandler.js";

// Module routes
import authRoutes from "./modules/authentication/auth.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import clientRoutes from "./modules/clients/client.routes.js";
import documentRoutes from "./modules/documents/document.routes.js";
import accountingRoutes from "./modules/accounting/accounting.routes.js";
import taxRoutes from "./modules/tax/tax.routes.js";
import reconciliationRoutes from "./modules/reconciliation/reconciliation.routes.js";
import reportRoutes from "./modules/reports/report.routes.js";
import filingRoutes from "./modules/filings/filing.routes.js";

const app = express();

// Disable Express identification header.
app.disable("x-powered-by");

// Parse incoming requests.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({
  extended: true,
  limit: "1mb",
}));

// Configure CORS.
app.use(
  cors({
    origin: environment.CORS_ORIGIN,
    credentials: true,
  })
);

// Request logging.
app.use(requestLogger);

// API prefix.
const API_PREFIX = `/api/${environment.API_VERSION}`;

// Health-check endpoint.
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: `${environment.APP_NAME} is running.`,
    environment: environment.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Register module routes.
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/clients`, clientRoutes);
app.use(`${API_PREFIX}/documents`, documentRoutes);
app.use(`${API_PREFIX}/accounting`, accountingRoutes);
app.use(`${API_PREFIX}/tax`, taxRoutes);
app.use(`${API_PREFIX}/reconciliation`, reconciliationRoutes);
app.use(`${API_PREFIX}/reports`, reportRoutes);
app.use(`${API_PREFIX}/filings`, filingRoutes);

// Handle unknown routes.
app.use((req, res, next) => {
  const error = new Error(
    `Route not found: ${req.method} ${req.originalUrl}`
  );

  error.statusCode = 404;
  next(error);
});

// Centralized error handler (must remain last).
app.use(errorHandler);

export default app;
