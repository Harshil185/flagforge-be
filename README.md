<p align="center">
  <img src="./public/banner.png" alt="FlagForge Banner" width="760" />
</p>

# FlagForge — Multi-Environment Feature Flag & Canary Rollout Engine

A production-structured feature flag and progressive delivery API built with **NestJS, PostgreSQL (Neon), Prisma, TypeScript, Docker, and GitHub Actions**. FlagForge isolates flags across `DEVELOPMENT`, `STAGING`, and `PRODUCTION` environments, authenticates SDK requests via SHA-256 hashed API keys, evaluates attribute targeting rules and deterministic SHA-256 percentage rollouts without N+1 queries, and records every change in a transactional audit trail.

- **Live Interactive API Docs (Swagger):** https://flagforge-be.onrender.com/docs
- **Live Health Check:** https://flagforge-be.onrender.com/health

*(Hosted on Render's free tier — the first request after inactivity may take ~30–50 seconds to cold-start.)*

---

## Architecture

```mermaid
flowchart LR
  Admin[Admin API] -->|Prisma $transaction| PG[(Neon PostgreSQL)]
  Admin -->|Before/After Diff| Audit[(AuditLog Table)]
  SDK[Client / Backend SDK] -->|x-api-key Header| Guard[ApiKeyGuard SHA-256 Lookup]
  Guard -->|Authenticated Env| Eval[Evaluation Engine]
  Eval -->|1 Query WHERE key IN| PG
  Eval -->|1. Targeting Rules| Rules[EQUALS / IN / ENDS_WITH]
  Eval -->|2. Fallback| Bucket[SHA-256 Bucket 0..99 < rollout%]
```

---

## Core Engineering Highlights

- **Multi-Environment Isolation:** Creating a project atomically provisions `DEVELOPMENT`, `STAGING`, and `PRODUCTION` environments inside a single `prisma.$transaction`, returning plaintext keys once while persisting only SHA-256 hashes (`apiKeyHash`).
- **Deterministic Canary Bucketing:** Evaluates `parseInt(sha256(flagKey + ':' + userId).slice(0, 8), 16) % 100` so a user never flips buckets across servers or when increasing a rollout from 20% to 50%.
- **Attribute Targeting Rules:** Supports prioritized `EQUALS`, `IN`, and `ENDS_WITH` rules stored using native PostgreSQL `String[]` arrays.
- **N+1-Free Batch Evaluation:** `POST /api/evaluate/batch` loads all requested flags and rules for an environment in a single `WHERE key IN (...)` query.
- **Transactional Audit Trail:** Every project creation, flag toggle, rollout adjustment, and rule change writes an immutable `AuditLog` entry with before/after diffs in the same SQL transaction.
- **Automated Testing & CI/CD:** Jest unit tests (deterministic hashing & 1,000-user distribution), Supertest E2E suite, GitHub Actions CI, and a multi-stage Alpine `Dockerfile` that runs `prisma migrate deploy` on boot.

---

## API Endpoints

| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | API uptime & live PostgreSQL `SELECT 1` check |
| `POST` | `/api/projects` | Admin | Create project + auto-provision 3 environments & API keys |
| `GET` | `/api/projects` | Admin | List projects and environments (keys masked to prefix) |
| `GET` | `/api/projects/:projectKey/audit-logs` | Admin | View chronological audit trail with before/after diffs |
| `POST` | `/api/projects/:projectKey/environments/:envType/flags` | Admin | Create a feature flag in an environment |
| `GET` | `/api/projects/:projectKey/environments/:envType/flags` | Admin | List flags & rules in an environment |
| `PATCH` | `/api/flags/:flagId` | Admin | Toggle `enabled` or update `rolloutPercentage` (0–100) |
| `POST` | `/api/flags/:flagId/rules` | Admin | Add a targeting rule (`EQUALS`, `IN`, `ENDS_WITH`) |
| `DELETE` | `/api/flags/rules/:ruleId` | Admin | Remove a targeting rule |
| `POST` | `/api/evaluate` | `x-api-key` | Evaluate a single flag for a user context |
| `POST` | `/api/evaluate/batch` | `x-api-key` | Evaluate multiple flags in one SQL query |

---

## How to Test Live (Zero Setup via Swagger UI)

Open **https://flagforge-be.onrender.com/docs** and run this 2-minute walkthrough:

### 1. Provision a Project & Copy Your Production Key
Call **`POST /api/projects`** with:
```json
{
  "key": "demo-checkout",
  "name": "Demo Checkout Platform",
  "description": "Canary feature flag demo"
}
```
Copy the **`PRODUCTION` `apiKey`** (`ff_prod_...`) from the response.

### 2. Create a Canary Flag & Add a Targeting Rule
Call **`POST /api/projects/demo-checkout/environments/PRODUCTION/flags`** with:
```json
{
  "key": "new-upi-checkout",
  "name": "New UPI One-Tap Checkout",
  "enabled": true,
  "rolloutPercentage": 25
}
```
Copy the returned flag **`id`**, then call **`POST /api/flags/{flagId}/rules`** with:
```json
{
  "attribute": "plan",
  "operator": "IN",
  "values": ["pro", "enterprise"],
  "priority": 1
}
```

### 3. Evaluate Flags as an Authenticated SDK
1. Click the green **Authorize** button (top right of Swagger UI), paste your `ff_prod_...` key, and click **Authorize**.
2. Call **`POST /api/evaluate`** with a `pro` user (triggers rule override):
   ```json
   {
     "flagKey": "new-upi-checkout",
     "userId": "user_42",
     "attributes": { "plan": "pro", "region": "IN" }
   }
   ```
   Returns `"enabled": true, "reason": "RULE_MATCH"`.
3. Change `"plan"` to `"free"` and execute 3 times — note that **`bucket`** (0–99) is 100% deterministic and never changes.
4. Call **`POST /api/evaluate/batch`** with:
   ```json
   {
     "flagKeys": ["new-upi-checkout", "dark-mode"],
     "userId": "user_42",
     "attributes": { "plan": "free" }
   }
   ```
5. Call **`GET /api/projects/demo-checkout/audit-logs`** to inspect every logged change in reverse chronological order.

---

## Local Setup & Tests

```bash
git clone https://github.com/Harshil185/flagforge-be.git
cd flagforge-be
npm install
cp .env.example .env
# Add your Neon PostgreSQL DATABASE_URL in .env

npx prisma migrate dev
npm test
npm run test:e2e
npm run start:dev
```

### Run with Docker

```bash
docker build -t flagforge-be .
docker run -p 4002:4002 --env-file .env flagforge-be
```
