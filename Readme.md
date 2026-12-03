# CA & Automation Management System

A centralized accounting and workflow automation platform designed to simplify and streamline the daily operations of Chartered Accountant (CA) firms.

The platform aims to automate repetitive accounting activities, improve client management, simplify document processing, and provide efficient financial and tax management through a unified system.

## Project Overview

The CA & Automation Management System will provide CA firms with a centralized platform to manage multiple clients, financial documents, accounting transactions, tax calculations, bank reconciliations, financial reports, approvals, and statutory filings.

The system will follow a modular architecture to maintain scalability, maintainability, and the possibility of extracting individual modules into independent microservices in the future.

## Key Features

- **Client Management:** Centralized client profiles and CA/accountant assignments.
- **Document Management:** Document uploads, version management and OCR processing.
- **Accounting Management:** Income, expenses and financial transaction management.
- **GST & Tax Management:** Tax calculations and tax record management.
- **Bank Reconciliation:** Matching bank transactions with accounting records.
- **Financial Reporting:** Generation of financial statements and reports.
- **Approval & Filing:** Approval workflows and statutory filing management.
- **Authentication & Authorization:** Role-based access for different users.
- **Audit Logging:** Tracking important system activities and changes.
- **Background Processing:** Asynchronous document processing, report generation and notifications.

## User Roles

| Role | Responsibility |
|---|---|
| ADMIN | Overall system and user management |
| CA | Client management, accounting supervision and approvals |
| ACCOUNTANT | Accounting operations, document processing and reconciliation |
| CLIENT | Access to assigned client information and documents |

## Technology Stack

### Frontend
- Flutter

### Backend
- Node.js
- Express.js
- JavaScript (ES Modules)
- REST APIs

### Database & ORM
- MySQL
- Prisma ORM 7

### Authentication & Validation
- JWT
- bcryptjs
- Zod

### Infrastructure & Background Processing
- Redis
- RabbitMQ
- Node.js Workers

### File Storage
- Local Storage (Development)
- Cloud Object Storage (Planned)

### Development & Version Control
- Git
- GitHub
- Docker

## System Architecture

**Architecture Pattern:** Modular Monolith

The backend is organized into independent business modules, each responsible for a specific functional area. Shared infrastructure components handle database connectivity, caching, message queues, storage, authentication and application-level utilities.

The architecture is designed to support future microservice extraction when required.

## Core Backend Modules

| Module | Description |
|---|---|
| Authentication | Login, authentication and authorization |
| Users | User account and role management |
| Clients | Client profiles and assignments |
| Documents | Document uploads, versions and OCR |
| Accounting | Financial transactions and accounting operations |
| Tax | GST and tax calculations |
| Reconciliation | Bank transaction reconciliation |
| Reports | Financial report generation |
| Filings | Approval and statutory filing workflows |

## Important Backend Files

```text
backend/
│
├── src/
│   ├── config/
│   │   ├── environment.js
│   │   ├── database.js
│   │   ├── redis.js
│   │   ├── rabbitmq.js
│   │   └── storage.js
│   │
│   ├── modules/
│   │   ├── authentication/
│   │   ├── users/
│   │   ├── clients/
│   │   ├── documents/
│   │   ├── accounting/
│   │   ├── tax/
│   │   ├── reconciliation/
│   │   ├── reports/
│   │   └── filings/
│   │
│   ├── middleware/
│   ├── database/
│   ├── queues/
│   ├── workers/
│   ├── integrations/
│   ├── storage/
│   ├── utils/
│   │
│   ├── app.js
│   └── server.js
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── tests/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── prisma.config.ts
```

### Important Configuration Files

| File | Purpose |
|---|---|
| `environment.js` | Central environment configuration |
| `database.js` | MySQL and Prisma connection |
| `redis.js` | Redis configuration |
| `rabbitmq.js` | RabbitMQ configuration |
| `storage.js` | File storage configuration |
| `app.js` | Express application setup |
| `server.js` | Backend server entry point |
| `schema.prisma` | Database models and relationships |
| `prisma.config.ts` | Prisma configuration |
| `DEVELOPMENT_LOG.md` | Daily development history |

## Database Design

The database is designed around the following 15 core entities:

1. USERS
2. CLIENTS
3. CLIENT_ASSIGNMENTS
4. DOCUMENTS
5. DOCUMENT_VERSIONS
6. TRANSACTIONS
7. BANK_ACCOUNTS
8. BANK_TRANSACTIONS
9. RECONCILIATIONS
10. RECONCILIATION_MATCHES
11. TAX_RECORDS
12. FINANCIAL_REPORTS
13. FILINGS
14. APPROVALS
15. AUDIT_LOGS

## Project Documentation

- `README.md` – Project overview, technology stack, architecture and important files.
- `DEVELOPMENT_LOG.md` – Day-to-day development activities, implementation progress and pending tasks.

## Project Status

**Development in Progress**

The backend configuration foundation and project structure are being established. Business module implementation, API development, frontend integration and testing will follow.

---

**Project:** CA & Automation Management System  
**Architecture:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Frontend:** Flutter  
**Database:** MySQL + Prisma ORM