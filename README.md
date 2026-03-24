# SmartHire Frontend

React + TypeScript frontend for the SmartHire AI-powered Applicant Tracking System. Provides a public candidate application form, an authenticated HR dashboard with semantic search, user management, and audit log views.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Installation](#installation)
- [Running the App](#running-the-app)
- [Building for Production](#building-for-production)
- [Project Structure](#project-structure)
- [Pages & Routes](#pages--routes)
- [Key Features](#key-features)

---

## Tech Stack

| Concern | Technology |
|---------|-----------|
| Framework | React 18 + TypeScript |
| Build tool | Vite 5 |
| Styling | TailwindCSS 3 + @tailwindcss/forms |
| Routing | React Router v6 |
| Server state | TanStack React Query v5 |
| Client state | Zustand (persisted to localStorage) |
| Forms | React Hook Form + Zod validation |
| HTTP client | Axios (with JWT interceptors + refresh token queue) |
| Icons | Lucide React |
| Notifications | react-hot-toast |
| Date formatting | date-fns |

---

## Prerequisites

- Node.js 20+
- The SmartHire backend running at `http://localhost:3000`

---

## Environment Variables

Create a `.env` file in the frontend root (optional — defaults work for local dev):

```env
VITE_API_URL=http://localhost:3000/api/v1
```

The Vite dev server is pre-configured to proxy `/api/*` requests to `http://localhost:3000`.

---

## Installation

```bash
npm install
```

---

## Running the App

```bash
# Development server (hot reload)
npm run dev
```

The app is available at `http://localhost:5173`.

---

## Building for Production

```bash
npm run build
npm run preview   # Preview the production build locally
```

Output is in `dist/`. Serve with any static file server (Nginx, Vercel, etc.).

---

## Project Structure

```
src/
├── api/               # API service layer (axios calls per domain)
│   ├── client.ts      # Axios instance with JWT + refresh interceptors
│   ├── auth.ts        # login, logout, refresh, getMe
│   ├── applications.ts
│   ├── search.ts
│   ├── users.ts
│   └── admin.ts
├── components/
│   ├── layout/        # AppLayout, Sidebar, PageHeader, ProtectedRoute
│   └── ui/            # Button, Card, Input, Badge, Modal, Pagination, ...
├── pages/
│   ├── public/        # ApplyPage, SuccessPage (no auth required)
│   ├── auth/          # LoginPage
│   ├── dashboard/     # DashboardPage
│   ├── applications/  # ApplicationsPage, ApplicationDetailPage
│   ├── search/        # SearchPage
│   └── admin/         # UsersPage, AuditPage
├── store/
│   └── auth.ts        # Zustand store (user, tokens, isAuthenticated)
├── types/
│   └── index.ts       # Shared TypeScript interfaces
├── utils/
│   └── index.ts       # Date, status badge, formatting helpers
├── App.tsx            # Router + QueryClient setup
└── main.tsx           # React entry point
```

---

## Pages & Routes

| Route | Auth | Page | Description |
|-------|------|------|-------------|
| `/apply` | Public | ApplyPage | Candidate resume submission form |
| `/apply/success` | Public | SuccessPage | Confirmation after submission |
| `/login` | Public | LoginPage | HR team login |
| `/dashboard` | JWT | DashboardPage | Stats overview + recent applications |
| `/applications` | JWT | ApplicationsPage | Filterable list of all applications |
| `/applications/:id` | JWT | ApplicationDetailPage | Full candidate profile + AI-extracted data |
| `/search` | JWT | SearchPage | Natural language candidate search |
| `/admin/users` | Admin only | UsersPage | Create/edit/deactivate HR users |
| `/admin/audit` | Admin only | AuditPage | System audit trail |

---

## Key Features

### Public Application Form
- Resume upload (PDF / DOC / DOCX, max 10 MB)
- Client-side file validation before upload
- Zod schema validation on all fields
- Redirects to success page on submission

### Semantic Search
- HR types plain English query (e.g. "senior React developer with fintech experience")
- Optional filters: minimum years of experience, required skills
- Results ranked by AI similarity score (0–1)

### Authentication
- JWT access tokens (15m) stored in Zustand + persisted to localStorage
- Automatic silent token refresh via Axios response interceptor
- Concurrent refresh requests are queued (single refresh call, not N parallel)
- Redirects to `/login` on auth failure

### Role-Based Access
- `ADMIN` — full access including user management and audit logs
- `HR` / `RECRUITER` — applications, search, dashboard only
- Sidebar navigation adapts to role
- `ProtectedRoute` blocks unauthorised route access at the component level

See [ARCHITECTURE.md](./ARCHITECTURE.md) for a full breakdown.
