# MarketSphere

Multi-vendor marketplace application built with Next.js, Express, TypeScript and PostgreSQL.

## Current Features

- Customer storefront and product discovery
- Authentication and user roles
- Shopping cart
- Orders
- Seller dashboard
- Admin dashboard
- Product and seller management
- PostgreSQL database
- REST API
- GitHub Actions CI workflow

## Architecture

- `apps/web` — Next.js frontend
- `apps/api` — Express REST API
- PostgreSQL — persistent data storage
- `.github/workflows/ci.yml` — automated backend and frontend build checks

## Local Development

### Frontend

```bash
cd apps/web
npm install
npm run dev
```

Frontend URL: http://localhost:3000

### Backend

```bash
cd apps/api
npm install
npm run dev
```

Backend URL: http://localhost:5000

## Production Build

### Backend

```bash
cd apps/api
npm run build
```

### Frontend

```bash
cd apps/web
npm run build
```

## Application Routes

- Storefront: `/`
- Seller dashboard: `/seller`
- Admin dashboard: `/admin`

## Technology Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Node.js
- Express
- PostgreSQL
- Git
- GitHub Actions

## CI/CD

GitHub Actions workflow automatically builds the backend and frontend when changes are pushed to the main branch or when pull requests are created.

## Limitations

This project is currently under development. Features requiring external integrations or additional testing may not be production-ready.