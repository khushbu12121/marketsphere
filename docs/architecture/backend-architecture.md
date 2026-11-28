
# MarketSphere — Backend Architecture

## Overview

The backend is built using Node.js, Express, and TypeScript. It exposes REST APIs to the frontend and manages authentication, authorization, business logic, and database interactions.

## Backend Request Flow

```mermaid
flowchart TD
    Client[Next.js Frontend]
    Routes[API Routes]
    Middleware[Middleware Layer]
    Auth[Authentication]
    RBAC[Role Authorization]
    Modules[Business Logic Modules]
    DB[(PostgreSQL)]
    Response[API Response]

    Client --> Routes
    Routes --> Middleware
    Middleware --> Auth
    Auth --> RBAC
    RBAC --> Modules
    Modules --> DB
    DB --> Modules
    Modules --> Response
    Response --> Client
```

## Backend Structure

```text
apps/api/
├── src/
│   ├── config/
│   ├── middleware/
│   ├── modules/
│   ├── routes/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── database/
├── tests/
├── package.json
└── tsconfig.json
```

## Core Responsibilities

### Routes
Routes expose API endpoints and connect incoming requests to the appropriate handlers.

### Middleware
Middleware handles request processing, authentication, authorization, and other cross-cutting functionality.

### Modules
Modules contain domain-specific functionality and business logic.

### Configuration
Configuration files manage application settings and external dependencies.

### Utilities
Utility functions support reusable backend functionality.

## Authentication and Authorization

Protected API endpoints use authentication middleware.

Role-based authorization restricts access according to user roles, including:

- Customer
- Seller
- Admin

## API Modules

The backend supports marketplace functionality including:

- Authentication
- Products
- Cart
- Orders
- Sellers
- Admin operations

## API Testing

Backend API tests use the Node.js test runner.

Tests cover:

- API health
- Root endpoint
- Product endpoint
- Login validation
- Protected admin endpoints
- Protected seller endpoints
- Cart endpoint
- Invalid routes

## Build

```bash
cd apps/api
npm install
npm run build
npm test
```
