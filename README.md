# Claims Management System

Monorepo for the Bdeo Full-Stack Exercise: a tool for claim managers to manage claims and their associated damages.

## Structure

- **`/backend`** – Node.js + TypeScript REST API (Express, MongoDB). Aligned with `openapi.yaml`.
- **`/frontend`** – Angular 21 app (Claim List, Claim Detail, reactive forms).
- **`openapi.yaml`** – API contract (SDD). Define and use this before implementing endpoints.

## Prerequisites

- **Node.js** >= 18 (see `engines` in root `package.json`).
- **Docker** – The project is configured to run MongoDB via Docker (image `mongo:7`). [Docker Desktop](https://www.docker.com/products/docker-desktop/) must be installed and running.
- **npm** (or use the same commands with yarn/pnpm in each folder).

## MongoDB (Docker)

The project is **configured to use MongoDB with Docker**. No local MongoDB install is required.

1. From the repository root, start MongoDB:

   ```bash
   docker compose up -d
   ```

2. This starts MongoDB 7 in the container `claims-mongodb` on port **27017**. The database `claims-db` is created when the backend first connects.
3. Verify the container is running: `docker ps` (you should see `claims-mongodb`).
4. To stop: `docker compose down`.

Backend default connection string: `mongodb://localhost:27017/claims-db` (no extra config needed when using Docker).

### Alternatives (without Docker)

- **Local MongoDB:** Install [MongoDB Community Server](https://www.mongodb.com/try/download/community) and ensure it listens on `localhost:27017`; the same connection string applies.
- **MongoDB Atlas:** Set `MONGO_URI` when running the backend (e.g. PowerShell: `$env:MONGO_URI="mongodb+srv://user:password@cluster.xxxxx.mongodb.net/claims-db"`).

## Setup

From the repository root:

```bash
# Install all dependencies (root + backend + frontend)
npm run install:all
```

Or per project:

```bash
npm run install:backend   # install backend dependencies
npm run install:frontend  # install frontend dependencies
```

## Running the application

- **Backend** (API at `http://localhost:3000/api`):

  ```bash
  npm run dev:backend
  ```

- **Frontend** (dev server with proxy to backend):

  ```bash
  npm run dev:frontend
  ```

Then open `http://localhost:4200`.

## Build

```bash
npm run build           # build backend + frontend
npm run build:backend   # build backend only (output: backend/dist)
npm run build:frontend  # build frontend only (output: frontend/dist/frontend)
```

## Backend tests and coverage

Unit and integration tests (Jest). Coverage threshold: **> 95%**.

```bash
# Run tests
npm run test:backend

# Run tests with coverage report
npm run test:backend:cov
```

Coverage report is generated in **`backend/coverage/`** (HTML: `backend/coverage/lcov-report/index.html`).

Backend tests include **unit tests** (repositories, services, with mocks) and **integration tests** (API against in-memory MongoDB), including the check that **total amount = sum of damage prices**. Ensure backend dependencies are installed (`npm run install:backend` or `npm install` in `backend/`) so that `mongodb-memory-server` is available for integration tests.

## Configuration

### Versions (reference)

| Component   | Version / constraint | Notes                                      |
| ----------- | -------------------- | ------------------------------------------ |
| Node.js     | >= 18                | Root `package.json` `engines`.             |
| Backend     | Node + TypeScript 5.x, Express 4.x, Mongoose 8.x | See `backend/package.json`.        |
| Frontend    | Angular 21, TypeScript 5.x | See `frontend/package.json`.           |
| MongoDB     | 7 (Docker image `mongo:7`) | Used when running with Docker.        |

### Backend (Node.js / Express)

| Setting      | Default                                   | Description                    |
| ------------ | ----------------------------------------- | ------------------------------ |
| `PORT`       | `3000`                                    | API server port.               |
| `MONGO_URI`  | `mongodb://localhost:27017/claims-db`     | Matches Docker setup; override for Atlas or custom. |

- **Config file:** `backend/src/config.ts` (reads from `process.env`).
- **Output:** compiled to `backend/dist/` when running `npm run build:backend`.

### Frontend (Angular)

| Setting        | Value              | Description                                  |
| -------------- | ------------------ | -------------------------------------------- |
| Dev server    | `http://localhost:4200` | `ng serve` when using `npm run dev:frontend`. |
| API proxy     | `/api` → `http://localhost:3000` | `frontend/proxy.conf.json`; requests to `/api/*` go to backend. |
| Build output  | `frontend/dist/frontend/` | After `npm run build:frontend`.               |

- **Angular config:** `frontend/angular.json` (proxy, styles, assets).
- **TypeScript:** `frontend/tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json`.

### MongoDB (Docker – default setup)

The repo is configured to use **MongoDB via Docker**. No `MONGO_URI` change is needed when using this setup.

| Setting     | Value             | Description                          |
| ----------- | ----------------- | ------------------------------------ |
| Image       | `mongo:7`         | In `docker-compose.yml`.             |
| Container   | `claims-mongodb`  | Container name.                      |
| Host port   | `27017`           | Mapped to container; backend connects to `localhost:27017`. |
| Volume      | `mongodb_data`    | Data persistence.                    |

- **Compose file:** `docker-compose.yml` at project root.
- **Commands:** `docker compose up -d` (start), `docker compose down` (stop), `docker ps` (verify).

### Tests and coverage (backend)

| Setting        | Value                    | Description                          |
| -------------- | ------------------------- | ------------------------------------ |
| Runner        | Jest                      | Config in `backend/jest.config.js`.  |
| Threshold     | **> 95%** (all metrics)   | Branches, functions, lines, statements. |
| Coverage dir  | `backend/coverage/`       | Generated by `npm run test:backend:cov`. |
| HTML report   | `backend/coverage/lcov-report/index.html` | Open in browser to inspect coverage. |

- **Command for coverage report (submission):** from repo root run `npm run test:backend:cov`.

## API contract

See **`openapi.yaml`** for the full API specification (claims and damages CRUD, validation rules, and status transitions).

## AI usage (exercise requirement)

See **`AI_LOG.md`** for how AI tools were used to achieve high-coverage tests and how frontend reactive logic was supervised.

## Submission

- **Format:** Git repository (monorepo). This README details the configuration (see above) and the command for the coverage report.
- **Coverage report command (from repo root):** `npm run test:backend:cov`  
  Report is generated in `backend/coverage/` (HTML: `backend/coverage/lcov-report/index.html`).
