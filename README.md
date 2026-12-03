# JobTracker — AI-Powered Job Application Vault

JobTracker is a full-stack web application that helps job seekers organize, track, and manage their job applications in one place. Instead of manually copying every field from a job board, you can upload a screenshot of any job posting and let **Google Gemini AI** extract the structured details automatically.

---

## Use Case

- **Capture job postings in seconds:** Upload a screenshot (PNG, JPG, WebP) from LinkedIn, Indeed, Glassdoor, or any career page, and auto-fill company, title, role, summary, salary range, location, requirements, deadlines, and contact info.
- **Track application progress:** Move applications through `SAVED`, `APPLIED`, `INTERVIEW`, `OFFER`, and `REJECTED` stages with live summary metrics, search, and status filters.
- **Keep everything organized:** Store personal notes, application dates, and full job descriptions securely per user account.

---

## Architecture & Tech Stack

```text
JobTracker/
├── backend/              # NestJS 11 REST API, Prisma 7 + PostgreSQL, Passport JWT, Gemini AI
├── frontend/             # React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, RHF + Zod
└── packages/contracts/   # Shared TypeScript interfaces (ApiResponse, User, ApplicationCard, ApplicationDetaill)
```

### Advanced Concepts Implemented

- **AI Extraction with Model Cascade & Exponential Backoff:**
  [AiService](file:///home/mait-taj/Desktop/JobTracker/backend/src/ai/ai.service.ts) sends base64-encoded screenshots to Gemini with `responseMimeType: 'application/json'`, retries transient `429`/`503` errors with exponential backoff, and automatically falls back across a model cascade (`gemini-3.8-flash` -> `gemini-3.6-flash` -> `gemini-3.5-flash-lite`).
- **Stateless Access + Stateful `httpOnly` Refresh Token Rotation:**
  Short-lived JWT access tokens stay in memory on the client (never in `localStorage`), while long-lived refresh tokens are stored in `httpOnly`, `sameSite: 'strict'` cookies and hashed with `bcrypt` in PostgreSQL. Each `/auth/refresh` call revokes the old token and issues a new pair.
- **Race-Free Silent Refresh Queue:**
  The Axios response interceptor in [axios.ts](file:///home/mait-taj/Desktop/JobTracker/frontend/src/lib/axios.ts) deduplicates concurrent `401` responses using a single shared refresh promise, then replays all queued requests seamlessly once a new access token arrives.
- **Shared End-to-End Contracts:**
  [packages/contracts](file:///home/mait-taj/Desktop/JobTracker/packages/contracts/src/index.ts) provides a single source of truth for API response envelopes and domain types across NestJS controllers and React components.

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22`
- **PostgreSQL** database
- **Google Gemini API Key**

### 1. Configure Environment

Create `backend/.env` with:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/jobtracker"
ACCESS_SECRET="your-access-secret"
ACCESS_EXPIRATION=900
REFRESH_SECRET="your-refresh-secret"
REFRESH_EXPIRATION=604800
GEM_API_KEY="your-gemini-api-key"
PORT=3000
MODE="DEV"
CORS_ORIGIN="http://localhost:5173"
```

Optionally create `frontend/.env` if your backend runs on a custom URL:

```env
VITE_API_BASE_URL="http://localhost:3000"
```

### 2. Run Database Migrations

```bash
cd backend
npx prisma migrate deploy
```

### 3. Start Development Servers

```bash
# Terminal 1 — Backend
npm --prefix backend run start:dev

# Terminal 2 — Frontend
npm --prefix frontend run dev
```

---

## Containerization (Docker)

Run the entire stack (**PostgreSQL + NestJS Backend + React/Nginx Frontend**) with Docker Compose:

```bash
cp .env.docker.example .env
# Edit .env with your secrets and GEM_API_KEY
docker compose up --build -d
```

- Frontend & API proxy: `http://localhost` (Nginx serves the SPA and proxies `/api/*` to `backend:8080`)
- Backend health check: `http://localhost:8080/health`
- Use `MODE=DEV` in `.env` when testing on plain `http://localhost`; switch to `MODE=PROD` when deployed behind HTTPS.

---

## Scripts

```bash
# Backend
npm --prefix backend run build
npm --prefix backend run lint -- --max-warnings=0
npm --prefix backend test

# Frontend
npm --prefix frontend run build
npm --prefix frontend run lint
```
