# MarketSphere

A full-stack multi-vendor marketplace application built with Next.js, React, TypeScript, Express, PostgreSQL, and FastAPI.

MarketSphere provides a platform for customers to discover products, manage shopping carts, and place orders. Sellers can manage their stores and products, while administrators oversee marketplace users, sellers, products, and orders.

---

## Features

### Customer
- Browse and discover products
- User registration and authentication
- Shopping cart management
- Order management
- Product details and search

### Seller
- Seller dashboard
- Product management
- Seller account management
- Store management

### Administrator
- Admin dashboard
- User management
- Seller management
- Product management
- Order management
- Marketplace overview

### Backend Services
- REST API using Express and TypeScript
- PostgreSQL database
- Python-based pricing engine
- Product recommendation service
- Authentication and authorization
- Role-based access control
- API documentation using Swagger/OpenAPI

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend API | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| Python Services | Python, FastAPI |
| Testing | Node.js Test Runner, Pytest, Postman |
| API Documentation | OpenAPI / Swagger |
| CI/CD | GitHub Actions |
| Version Control | Git, GitHub |

---

# Architecture

## System Architecture

```mermaid
flowchart TD
    Customer[Customer]
    Seller[Seller]
    Admin[Administrator]

    Frontend[Next.js Frontend]

    Backend[Express REST API]

    Database[(PostgreSQL Database)]

    PythonService[FastAPI Python Service]

    Pricing[Pricing Engine]
    Recommendation[Recommendation Engine]

    Customer --> Frontend
    Seller --> Frontend
    Admin --> Frontend

    Frontend --> Backend

    Backend --> Database
    Backend --> PythonService

    PythonService --> Pricing
    PythonService --> Recommendation
```

## Architecture Documentation

- [System Architecture](docs/architecture/system-architecture.md)
- [Backend Architecture](docs/architecture/backend-architecture.md)
- [Database Architecture](docs/architecture/database-architecture.md)

## Application Architecture

```mermaid
flowchart LR
    subgraph Client
        Browser[Web Browser]
    end

    subgraph Frontend
        NextJS[Next.js Application]
        Storefront[Customer Storefront]
        SellerDashboard[Seller Dashboard]
        AdminDashboard[Admin Dashboard]
    end

    subgraph Backend
        Express[Express API]
        Auth[Authentication]
        Routes[API Routes]
        Middleware[Middleware]
        BusinessLogic[Business Logic]
    end

    subgraph Data
        PostgreSQL[(PostgreSQL)]
    end

    subgraph Python
        FastAPI[FastAPI]
        Pricing[Pricing Service]
        Recommendations[Recommendation Service]
    end

    Browser --> NextJS

    NextJS --> Storefront
    NextJS --> SellerDashboard
    NextJS --> AdminDashboard

    NextJS --> Express

    Express --> Auth
    Express --> Middleware
    Express --> Routes
    Routes --> BusinessLogic

    BusinessLogic --> PostgreSQL
    BusinessLogic --> FastAPI

    FastAPI --> Pricing
    FastAPI --> Recommendations
```

## CI/CD Architecture

```mermaid
flowchart TD
    Developer[Developer]
    GitHub[GitHub Repository]

    Push[Push to Main]
    PR[Pull Request]

    Workflow[GitHub Actions Workflow]

    Backend[Backend Build]
    Frontend[Frontend Build]
    Python[Python Tests]

    Success[Validation Successful]

    Developer --> GitHub
    GitHub --> Push
    GitHub --> PR

    Push --> Workflow
    PR --> Workflow

    Workflow --> Backend
    Workflow --> Frontend
    Workflow --> Python

    Backend --> Success
    Frontend --> Success
    Python --> Success
```

---

# Project Structure

```text
MarketSphere/
│
├── apps/
│   ├── web/
│   │   └── Next.js frontend application
│   │
│   └── api/
│       └── Express backend API
│
├── services/
│   └── marketplace-python/
│       ├── app.py
│       ├── requirements.txt
│       └── tests/
│           └── test_api.py
│
├── docs/
│   └── architecture/
│
├── infrastructure/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── .gitignore
└── README.md
```

---

# Prerequisites

Ensure the following are installed:

- Node.js
- npm
- Python 3.13+
- PostgreSQL
- Git

---

# Installation & Local Development

## 1. Clone the Repository

```bash
git clone https://github.com/khushbu12121/marketsphere.git

cd marketsphere
```

---

## 2. Backend Setup

Navigate to the backend:

```bash
cd apps/api
```

Install dependencies:

```bash
npm install
```

Configure environment variables according to your local setup.

Start the development server:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health endpoint:

```text
http://localhost:5000/api/health
```

---

## 3. Frontend Setup

Open another terminal:

```bash
cd apps/web
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:3000
```

---

## 4. Python Service Setup

Navigate to the Python service:

```bash
cd services/marketplace-python
```

Create a virtual environment:

```bash
python -m venv venv
```

### Windows

Activate the environment:

```powershell
.\venv\Scripts\Activate.ps1
```

### Linux / macOS

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the service:

```bash
uvicorn app:app --reload
```

Python service:

```text
http://localhost:8000
```

Interactive API documentation:

```text
http://localhost:8000/docs
```

---

# Python Service API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/pricing/calculate` | Calculate discount, final price, commission and seller payout |
| POST | `/recommendations` | Recommend products based on viewed and purchased categories |

---

# Application Routes

| Route | Description |
|---|---|
| `/` | Customer storefront |
| `/seller` | Seller dashboard |
| `/admin` | Admin dashboard |

---

# API Documentation

MarketSphere provides API documentation using Swagger/OpenAPI.

## Express API Documentation

Swagger UI:

```text
http://localhost:5000/api-docs
```

OpenAPI specification:

```text
http://localhost:5000/api-docs.json
```

## Python Service API Documentation

Interactive documentation:

```text
http://localhost:8000/docs
```

OpenAPI schema:

```text
http://localhost:8000/openapi.json
```

---

# API Testing

REST API endpoints were tested using Postman.

Testing covered:

- API health check
- User registration
- User login and authentication
- Product listing
- Product retrieval by ID or slug
- Shopping cart endpoints
- Authentication-protected endpoints
- Authorization and role-based access
- API response validation
- HTTP status code verification
- Error handling

Postman was used to validate API functionality, responses, and authentication behavior during development.

---

# Testing

## Backend API Tests

Navigate to:

```bash
cd apps/api
```

Run tests:

```bash
npm test
```

Build the backend:

```bash
npm run build
```

---

## Python Service Tests

Navigate to:

```bash
cd services/marketplace-python
```

Run the test suite:

```bash
pytest -v
```

---

## Frontend Build

Navigate to:

```bash
cd apps/web
```

Build the application:

```bash
npm run build
```

---

# Continuous Integration

MarketSphere uses GitHub Actions to automate project validation.

The CI pipeline is triggered by:

- Pushes to the `main` branch
- Pull requests targeting the `main` branch

## Pipeline Jobs

- Backend dependency installation and build
- Frontend dependency installation and build
- Python dependency installation and automated tests

Workflow configuration:

```text
.github/workflows/ci.yml
```

The GitHub Actions workflow has been successfully executed for the main branch.

All CI jobs completed successfully:

- Backend
- Frontend
- Python Service

GitHub Actions helps identify build failures and test issues before changes are merged.

---

# Security

- Environment variables for configuration
- Sensitive environment files excluded from version control
- Authentication middleware
- Role-based access control
- Protected administrative routes
- Protected seller routes
- Authorization checks for protected endpoints

---

# Development Status

MarketSphere is an actively developed full-stack marketplace project.

Implemented functionality includes:

- Customer-facing product browsing
- Authentication
- Shopping cart APIs
- Seller functionality
- Administrative management
- Backend REST APIs
- PostgreSQL database integration
- Python-based services
- Swagger API documentation
- Postman API testing
- GitHub Actions CI validation

The project has been tested locally, and the GitHub Actions CI pipeline validates the backend, frontend, and Python service.

Deployment and additional production-level testing remain future improvements.

---

# Future Improvements

- Production deployment
- Automated end-to-end testing
- Payment gateway integration
- Enhanced monitoring and logging
- Additional security hardening
- Performance optimization
- Improved automated test coverage
- Production database and infrastructure configuration

---

# Author

**Khushbu Bansal**

GitHub: [khushbu12121](https://github.com/khushbu12121)

Project Repository: [MarketSphere](https://github.com/khushbu12121/marketsphere)
