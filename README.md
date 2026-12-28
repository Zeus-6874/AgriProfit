<div align="center">

# AgriProfit

**Connecting Farmers. Empowering Businesses. Optimizing Agriculture.**

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat-square&logo=tailwindcss) ![Express](https://img.shields.io/badge/Express-222222?style=flat-square&logo=express) ![MongoDB](https://img.shields.io/badge/MongoDB-116149?style=flat-square&logo=mongodb&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel)

[Application source (`tl`)](https://github.com/Zeus-6874/AgriProfit/tree/tl) · [Demo](https://agriprofit.vercel.app/) · [Design & API documentation](docs/)

</div>

## Overview

AgriProfit is a full-stack hackathon prototype for B2B/B2G agricultural commerce and logistics. It helps farmers sell bulk produce to wholesalers and institutional buyers, coordinate delivery, and compare estimated net proceeds instead of choosing a market purely by its selling price.

> **Repository status:** The runnable React and Express implementation is on the [`tl` branch](https://github.com/Zeus-6874/AgriProfit/tree/tl). The default `main` branch holds the project documentation. Switch to `tl` before running the application locally.

## How it works

```mermaid
flowchart TD
    A[Farmer lists produce] --> B[Buyer places an order]
    B --> C[Farmer confirms and reserves stock]
    C --> D[Compare estimated delivery costs]
    D --> E[Direct delivery job]
    D -. Estimate only .-> H[Potential hub route]
    E --> F[Delivery partner accepts job]
    F --> G[Produce delivered and order completed]
    G --> R[Eligible participant reviews]
```

### Key capabilities

| Area | Implementation in `tl` |
| --- | --- |
| Farmer | Produce listings, orders, profit estimates and profiles |
| Buyer | Marketplace, bulk procurement and order tracking |
| Delivery partner | Available jobs, job acceptance, delivery status and earnings view |
| Optimization | Compares direct and hub-route cost estimates; ranks feasible options by net proceeds |
| Market insight | Stored mandi-price observations with source and simulation indicators |
| Reputation | Review API for eligible participants after completed transactions |
| Additional roles | Government buyer and hub manager interfaces |
| Access | Role-based routes, authentication and server-side validation |

The optimizer estimates **net proceeds = quantity × listing price − transport − handling − other modeled costs**. Direct delivery is bookable in the implemented flow; hub-route comparisons are estimates only. Live eNAM data, live freight rates, hub operations and real payments are not established by this snapshot. Ratings submission is implemented in the backend; deployment and complete frontend review flow are not verified.

## Architecture

```mermaid
flowchart LR
    U[Role-based React app] --> API[Express REST API]
    API --> DB[(MongoDB Atlas)]
    API --> OPT[Profit and route optimizer]
    OPT --> DB
    API --> MP[Stored market observations]
```

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | Node.js 20+, Express, Mongoose, JWT and Zod |
| Data | MongoDB |
| Deployment configuration | Vercel Functions and SPA routing |
| Tests | Node test runner, Vitest and Testing Library |

## Run locally

**Requirements:** Git, Node.js 20 or newer, npm and an isolated development MongoDB database.

```bash
git clone --branch tl https://github.com/Zeus-6874/AgriProfit.git
cd AgriProfit
npm ci
npm --prefix frontend ci
```

Copy [`backend/.env.example`](https://github.com/Zeus-6874/AgriProfit/blob/tl/backend/.env.example) to `backend/.env`. Set `MONGODB_URI` and a fresh `AGP_JWT_SECRET` (at least 32 characters). Keep these server-side and out of Git. For optional fictional demo data, configure `AGP_SEED_PASSWORD` and run `npm run seed` **only against a disposable development database**.

Start the API and frontend in separate terminals:

```bash
npm run dev:backend
```

```bash
npm --prefix frontend run dev
```

The local frontend runs at `http://localhost:5173`; the API defaults to `http://localhost:5000/api`. Check `/api/health` before testing database-dependent features.

### Build and test

```bash
npm run test:backend
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

The repository contains contract and database smoke tests for authentication, listings, orders, deliveries, optimization and reviews. Configure an isolated test database for database-dependent tests. Test outcomes have not been independently rerun as part of this README update.

## Project resources

| Document | Description |
| --- | --- |
| [MVP requirements](docs/MVP_REQUIREMENTS.md) | Scope, roles and feature requirements |
| [Order flow](docs/ORDER_FLOW.md) | Lifecycle and ownership |
| [Optimization engine](docs/OPTIMIZATION_ENGINE.md) | Costs and route comparisons |
| [Database schema](docs/DATABASE_SCHEMA.md) · [API contract](docs/API_CONTRACT.md) | Data and API design |
| [Deployment](docs/DEPLOYMENT.md) · [QA plan](docs/QA_TEST_PLAN.md) | Deployment and verification guidance |
| [Team rules](TEAM_RULES.md) · [Contributor instructions](AGENTS.md) | Collaboration and contribution guidelines |

The [application branch](https://github.com/Zeus-6874/AgriProfit/tree/tl) contains the implementation. The documentation records the original hackathon plan and may describe features not yet implemented.

## Team

Built collaboratively during the hackathon.

- **Lavkush** — team lead, backend, API, optimizer, integration and deployment.
- **Bhavesh** — frontend implementation.
- **Omkar** — interface design and design handoff.
- **Ritesh** — QA, integration support and demo preparation.

## Deployment notes

The last recorded production deployment for the repository is the `tl` revision [`e8b245c`](https://github.com/Zeus-6874/AgriProfit/commit/e8b245c8672735b0b967f9df60111ef7b9ca04c6). The later review API is present in the branch but not verified in that deployment. Demo availability and the full live order lifecycle have not been revalidated.

**Project stage:** implemented hackathon prototype; not a production agricultural marketplace.
