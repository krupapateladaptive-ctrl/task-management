# Task Management App

A full-stack Task Management application with per-user authentication, file attachments, email notifications, and live weather context — built with **NestJS + MongoDB** on the backend and **Next.js (App Router)** on the frontend.

## Live Links

- Frontend (Vercel): _add your deployed URL here_
- Backend (Render/Railway/Fly.io): _add your deployed URL here_
- GitHub repo: _add your repo URL here_

## Tech Stack

| Layer | Technology |
|---|---|
| Backend framework | NestJS (TypeScript) |
| Database | MongoDB + Mongoose |
| Auth | JWT (`@nestjs/jwt`, `passport-jwt`) + `bcryptjs` password hashing |
| File storage | Cloudinary (via Multer memory storage → stream upload) |
| Email | Nodemailer (SMTP — Gmail App Password or Resend SMTP) |
| Weather | OpenWeatherMap REST API |
| Frontend framework | Next.js 14 (App Router) + TypeScript |
| Styling | Tailwind CSS + lucide-react icons |
| Server state | TanStack Query (React Query) |
| Client auth state | React Context (`AuthContext`) |
| HTTP client | Axios with JWT bearer interceptor |

## Project Structure

```
task-management/
├── backend/                 # NestJS API
│   └── src/
│       ├── auth/            # register/login, JWT strategy & guard
│       ├── users/           # User schema
│       ├── tasks/           # Task schema, CRUD, filtering, pagination
│       └── common/
│           ├── email/       # Nodemailer confirmation/completion emails
│           ├── weather/     # OpenWeatherMap lookup by city
│           └── upload/      # Cloudinary file upload
└── frontend/                # Next.js App Router client
    └── src/
        ├── app/              # login, register, dashboard, root layout
        ├── components/       # Navbar, TaskCard, TaskFormModal, FilterBar, etc.
        ├── context/          # AuthContext, QueryProvider
        ├── lib/api.ts        # Axios instance + interceptors
        └── types/            # Shared TypeScript interfaces
```

## Setup Instructions

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # then fill in the values below
npm run start:dev      # runs on http://localhost:5000/api
```

**Required env vars** (`backend/.env`):

| Variable | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `FRONTEND_URL` | Used for CORS, e.g. `http://localhost:3000` |
| `MONGO_URI` | MongoDB Atlas (or local) connection string |
| `JWT_SECRET` | Long random string for signing tokens |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | From cloudinary.com dashboard |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASS` / `EMAIL_FROM` | SMTP creds (Gmail App Password works well for dev) |
| `OPENWEATHER_API_KEY` | From openweathermap.org free tier |

> If email or weather env vars are missing, those integrations no-op gracefully (logged, not thrown) so the core CRUD flow never breaks in dev.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev                  # runs on http://localhost:3000
```

`frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## API Overview

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account, returns JWT + user |
| POST | `/api/auth/login` | Authenticate, returns JWT + user |
| GET | `/api/tasks` | List current user's tasks — `page`, `limit`, `status`, `priority`, `search`, `startDate`, `endDate`, `sortBy`, `sortOrder` query params |
| GET | `/api/tasks/:id` | Get one task (must be owned by the caller) |
| POST | `/api/tasks` | Create task — `multipart/form-data` (supports `file` field) |
| PUT | `/api/tasks/:id` | Update task — same multipart shape |
| DELETE | `/api/tasks/:id` | Delete task |

All `/api/tasks*` routes require `Authorization: Bearer <token>` and are scoped to `req.user._id` — one user can never read or modify another user's tasks (enforced in `TasksService` via ownership check, not just a query filter).

## Architecture Notes

- **Auth**: passwords are hashed with `bcryptjs` in a Mongoose `pre('save')` hook so no route ever handles plaintext beyond the initial request. JWT payload only carries the user id (`sub`); `JwtStrategy` re-fetches the user on every request so revoked/deleted users are rejected immediately.
- **Ownership isolation**: every task query is scoped by `user: req.user._id`, and single-task operations additionally re-check `task.user.toString() === userId` and throw `403 Forbidden` otherwise — this protects against ID-guessing even if a filter were ever forgotten.
- **File uploads**: Multer buffers the file in memory; `UploadService` streams the buffer directly to Cloudinary (`upload_stream`) rather than writing to local disk, which keeps the API stateless and deploy-friendly on ephemeral filesystems (Render/Railway).
- **Weather**: fetched live (not cached/stored) each time a task list or detail is returned, keyed off the task's free-text `location` field. Failures return `null` rather than throwing, so a bad city string never breaks the task list.
- **Email**: creation and "marked done" transitions trigger emails asynchronously (fire-and-forget) so a slow SMTP call never blocks the API response; failures are logged only.
- **Error handling**: a global `AllExceptionsFilter` normalizes every error (validation, auth, not-found, unhandled) into a consistent `{ success, statusCode, message, path, timestamp }` JSON shape.
- **Frontend state**: server state (tasks) lives in TanStack Query for caching/invalidation; auth state lives in a small Context backed by `localStorage`. No global client store was needed given the app's size.

## Trade-offs / What I'd Improve With More Time

- Add refresh tokens (currently a single long-lived JWT) and a "remember me" vs short session choice.
- Move weather fetches behind a short-TTL cache (e.g. Redis or in-memory LRU keyed by city) to cut OpenWeatherMap calls when many tasks share a location.
- Add optimistic updates for create/update/delete instead of full query invalidation, for snappier perceived performance.
- Write integration tests (Jest + Supertest) for the auth and task ownership boundary, and component tests for the dashboard filters/pagination.
- Add drag-and-drop status changes (kanban-style board) as an alternative dashboard view.
- Validate file type/size limits explicitly (currently relies on Cloudinary defaults) and show upload progress in the UI.
