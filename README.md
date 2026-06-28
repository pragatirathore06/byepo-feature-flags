# Multi-Tenant Feature Flag Management System

A SaaS-style feature flag system with three separate frontends and a Node.js backend.

## Architecture

```
backend/          Express API + NeDB (file-based persistence)
frontend-super-admin/   Super Admin portal (plain HTML/JS)
frontend-admin/         Organization Admin portal (plain HTML/JS)
frontend-user/          End User feature check page (plain HTML/JS)
```

**Why NeDB over SQLite?** NeDB is pure JavaScript — no native compilation step, so it works out of the box on any platform without build tools. For a production system, this would be swapped for PostgreSQL.

## Roles & Credentials

| Role | How to access |
|------|---------------|
| Super Admin | Static credentials: `admin@byepo.com` / `superadmin123` |
| Org Admin | Sign up via Admin Frontend (requires an org to exist first) |
| End User | Sign up via User Frontend (requires an org to exist first) |

## Running the Backend

```bash
cd backend
npm install
npm start          # runs on http://localhost:3000
# or
npm run dev        # with auto-reload via nodemon
```

Data is persisted to `backend/data/*.db` files automatically.

## Using the Frontends

Open each HTML file directly in a browser — they all point to `http://localhost:3000`.

1. `frontend-super-admin/index.html` — Login as super admin, create orgs
2. `frontend-admin/index.html` — Sign up as org admin, manage feature flags
3. `frontend-user/index.html` — Sign up as end user, check if a feature is enabled

**Typical flow:**
1. Open Super Admin portal → login → create an organization (e.g. "Acme Corp")
2. Open Admin portal → sign up with that org → create feature flags, toggle them
3. Open User portal → sign up with same org → enter a feature key → see if it's enabled

## API Endpoints

### Public
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/orgs` | List all organizations (for signup dropdowns) |

### Super Admin (`POST /api/super-admin/login` for token)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/super-admin/login` | Login |
| GET | `/api/super-admin/orgs` | List all organizations |
| POST | `/api/super-admin/orgs` | Create an organization |

### Org Admin (`POST /api/admin/signup` or `login` for token)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/admin/signup` | Sign up (requires `org_id`) |
| POST | `/api/admin/login` | Login |
| GET | `/api/admin/flags` | List flags for admin's org |
| POST | `/api/admin/flags` | Create a flag |
| PUT | `/api/admin/flags/:id` | Enable / disable a flag |
| DELETE | `/api/admin/flags/:id` | Delete a flag |

### End User (`POST /api/user/signup` or `login` for token)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/user/signup` | Sign up (requires `org_id`) |
| POST | `/api/user/login` | Login |
| POST | `/api/user/check` | Check if `feature_key` is enabled for user's org |

## Authentication

Custom JWT implementation — no third-party auth providers. Tokens are signed with `HS256`, expire in 8 hours, and carry `{ role, org_id }` in the payload. The middleware enforces role-based access on every protected route.

## Self-Assessment

| Category | Rating | Notes |
|----------|--------|-------|
| Performance | Good | NeDB is synchronous in-process; each request completes in <5ms for this data size. Bottleneck at scale would be replacing NeDB with a proper DB. |
| Readability & Maintainability | Good | Routes are split by role, middleware is extracted, config is centralized. |
| Stability | Fair | Core happy paths and key error cases handled (unique violations, missing fields, wrong org). Not exhaustive on input sanitization. |
| Testability | Fair | Route handlers are thin and stateless given the DB import, which makes unit testing straightforward with a test datastore injected. No tests written given the time scope. |

## Trade-offs Made

- **NeDB over SQLite** — avoids native build tooling requirement; trade-off is no SQL joins and a file-per-collection model.
- **No HTTPS / rate limiting** — out of scope for a local demo; production would add these at the infrastructure layer.
- **Frontends as static files** — simplest approach; avoids a build step. A real product would use a framework with routing.
- **`org_feature` composite key** — NeDB lacks multi-field unique indexes, so a single `"<org_id>:<feature_key>"` field is used as a workaround.
