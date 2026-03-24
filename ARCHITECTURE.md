# SmartHire Frontend — Architecture

This document explains the structural decisions in the SmartHire frontend: how the app is organised, how state flows, how authentication works, and the reasoning behind each choice.

---

## Table of Contents

1. [High-Level Overview](#1-high-level-overview)
2. [Folder Structure & Rationale](#2-folder-structure--rationale)
3. [State Management Strategy](#3-state-management-strategy)
4. [API Layer & HTTP Client](#4-api-layer--http-client)
5. [Authentication Flow](#5-authentication-flow)
6. [Routing & Access Control](#6-routing--access-control)
7. [Form Handling](#7-form-handling)
8. [Component Design System](#8-component-design-system)
9. [Data Fetching Patterns](#9-data-fetching-patterns)
10. [Key Design Decisions](#10-key-design-decisions)

---

## 1. High-Level Overview

```
┌────────────────────────────────────────────────────────────────┐
│                     React App (Vite)                           │
│                                                                │
│  ┌─────────────┐   ┌──────────────┐   ┌────────────────────┐  │
│  │  Public     │   │  Auth Layer  │   │  HR Dashboard      │  │
│  │  /apply     │   │  /login      │   │  /dashboard        │  │
│  │  /apply/    │   │              │   │  /applications     │  │
│  │  success    │   │  Zustand     │   │  /search           │  │
│  └─────────────┘   │  auth store  │   │  /admin/*          │  │
│                    └──────┬───────┘   └─────────┬──────────┘  │
│                           │                     │             │
│  ┌────────────────────────▼─────────────────────▼───────────┐ │
│  │                    API Layer (src/api/)                   │ │
│  │  Axios client  │  auth.ts  │  applications.ts  │  ...    │ │
│  └──────────────────────────┬──────────────────────────────┘  │
│                             │                                  │
│  ┌──────────────────────────▼──────────────────────────────┐  │
│  │           TanStack React Query (server state)           │  │
│  │   useQuery (GET) │ useMutation (POST/PUT/DELETE/PATCH)  │  │
│  └─────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
                              │  HTTP
                              ▼
                  NestJS Backend API (port 3000)
```

---

## 2. Folder Structure & Rationale

```
src/
├── api/                 # All HTTP communication — one file per backend module
├── components/
│   ├── layout/          # Structural components (shell, navigation, route guards)
│   └── ui/              # Stateless design system components
├── pages/               # Route-level components grouped by domain
│   ├── public/          # No auth required
│   ├── auth/            # Login
│   ├── dashboard/
│   ├── applications/
│   ├── search/
│   └── admin/
├── store/               # Zustand stores (auth only)
├── types/               # Shared TypeScript interfaces
└── utils/               # Pure helper functions
```

**Why this structure?**

- **`api/` is isolated from components** — HTTP calls are never made directly inside components or hooks. This makes mocking trivial and keeps components concerned only with rendering.
- **`pages/` are route-coupled, `components/` are reusable** — a page component owns the data fetching and business logic for that route. UI components know nothing about the API.
- **`store/` holds only auth state** — everything else is server state managed by React Query. Keeping Zustand small prevents the "global state grows forever" anti-pattern.

---

## 3. State Management Strategy

The app uses two state managers with distinct responsibilities:

### Zustand — Client State (Auth)

```typescript
// src/store/auth.ts
interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean

  login(tokens, user): void
  logout(): void
  setTokens(accessToken, refreshToken): void
  clearAuth(): void
}
```

**What it manages:** Authentication state that must survive page refreshes and is needed by the Axios interceptor before any component mounts.

**Why Zustand?**
- Tiny bundle size (~1 KB)
- No boilerplate (no reducers, no actions/types files)
- `persist` middleware syncs to `localStorage` automatically (`smarthire-auth` key)
- Selectors are plain function calls — no `useSelector` memoisation overhead

**Why not Context + useReducer?**
Context re-renders every consumer on any change. The auth state is read by every protected page, so a Context-based solution would cause excessive re-renders. Zustand uses a subscription model that only re-renders components that read the changed slice.

### TanStack React Query — Server State

Used for every API call that returns data to be displayed:

```typescript
// Example: applications list
const { data, isLoading, error } = useQuery({
  queryKey: ['applications', { page, status, email }],
  queryFn: () => applicationsApi.getAll({ page, status, email }),
})

// Example: submitting a new user
const mutation = useMutation({
  mutationFn: usersApi.create,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['users'] })
    toast.success('User created')
  },
})
```

**Query client configuration:**
```typescript
{
  defaultOptions: {
    queries: {
      retry: 1,           // one retry on network failure
      staleTime: 30_000,  // data is fresh for 30 seconds
      refetchOnWindowFocus: false  // prevents surprise refreshes
    },
    mutations: {
      retry: 0            // mutations never auto-retry (avoid duplicate writes)
    }
  }
}
```

**Why React Query over SWR or raw useEffect?**
- `queryKey` array drives automatic cache invalidation — when a user is created, `invalidateQueries(['users'])` refetches the list automatically
- Pagination, loading, and error states are provided out of the box
- Devtools panel for debugging cache state during development
- Mutations integrate cleanly with optimistic updates if needed later

---

## 4. API Layer & HTTP Client

### Client Setup (`src/api/client.ts`)

```typescript
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1',
  timeout: 30_000,
})
```

**Request interceptor** — injects the access token on every outgoing request:
```typescript
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
```

**Response interceptor** — handles 401 (expired token) transparently:
```typescript
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status !== 401) throw error

    // Queue concurrent requests while refreshing (prevents N refresh calls)
    return new Promise((resolve, reject) => {
      refreshQueue.push({ resolve, reject })
      if (!isRefreshing) performRefresh()
    })
  }
)
```

**Refresh queue pattern:**
If 3 API calls fire simultaneously and all get a 401, only one refresh call is made. The other two are queued and resolved/rejected after the single refresh completes. Without this, the backend would receive 3 simultaneous refresh calls, and token rotation would cause 2 of them to fail (the first refresh revokes the token, leaving the other two with an invalid token).

### API Service Files

Each file maps 1:1 to a backend module:

| File | Methods | Backend module |
|------|---------|----------------|
| `auth.ts` | `login`, `logout`, `refresh`, `getMe` | `/auth` |
| `applications.ts` | `submit` (multipart), `getAll`, `getById`, `getResumeUrl` | `/applications` |
| `search.ts` | `search` | `/search` |
| `users.ts` | `getAll`, `getById`, `create`, `update`, `deactivate` | `/users` |
| `admin.ts` | `getStats`, `getAuditLogs` | `/admin`, `/audit` |

---

## 5. Authentication Flow

```
User visits /dashboard
        │
        ▼
ProtectedRoute checks useAuthStore.isAuthenticated
        │
        ├── false → redirect to /login
        │
        └── true → render page

User submits login form
        │
        ▼
LoginPage calls authApi.login(email, password)
        │
        ▼
Backend returns { accessToken, refreshToken, expiresIn, user }
        │
        ▼
useAuthStore.login(tokens, user)
  └── persisted to localStorage
        │
        ▼
Navigate to /dashboard

Access token expires (after 15m)
        │
        ▼
Any API call returns 401
        │
        ▼
Axios interceptor catches 401
        │
        ▼
authApi.refresh(storedRefreshToken)
  → POST /auth/refresh
  ← { accessToken, refreshToken }
        │
        ▼
useAuthStore.setTokens(newAccessToken, newRefreshToken)
        │
        ▼
Queued requests retry with new token

Refresh also fails (token expired or revoked)
        │
        ▼
useAuthStore.clearAuth()
Navigate to /login
```

---

## 6. Routing & Access Control

### Router Structure (`src/App.tsx`)

```
BrowserRouter
└── Routes
    ├── /login              → LoginPage      (PublicOnlyRoute — redirect if already authed)
    ├── /apply              → ApplyPage      (fully public)
    ├── /apply/success      → SuccessPage    (fully public)
    │
    └── / → AppLayout (ProtectedRoute wrapper)
         ├── /dashboard           → DashboardPage
         ├── /applications        → ApplicationsPage
         ├── /applications/:id    → ApplicationDetailPage
         ├── /search              → SearchPage
         ├── /admin/users         → UsersPage    (Admin role required)
         └── /admin/audit         → AuditPage    (Admin role required)
```

### ProtectedRoute Component

```typescript
function ProtectedRoute({ requiredRoles }: { requiredRoles?: UserRole[] }) {
  const { isAuthenticated, user } = useAuthStore()

  if (!isAuthenticated) return <Navigate to="/login" />

  if (requiredRoles && !requiredRoles.includes(user.role)) {
    return <Navigate to="/dashboard" />  // redirect, not 403 — better UX
  }

  return <Outlet />
}
```

**Two-level access control:**
1. **Is authenticated?** — checked by `ProtectedRoute` for all protected routes
2. **Has required role?** — checked for admin-only routes (`/admin/*`)

The backend enforces the same RBAC independently. Frontend guards are UX convenience, not a security boundary.

---

## 7. Form Handling

All forms use React Hook Form with Zod resolvers for type-safe, schema-driven validation.

### Pattern

```typescript
const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Minimum 8 characters'),
})

const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({
  resolver: zodResolver(schema),
})
```

**Why this combination?**
- React Hook Form uses uncontrolled inputs — no re-render on every keystroke
- Zod provides runtime validation that matches TypeScript types exactly (no `any` in error handling)
- Errors are type-safe: `errors.email.message` is always a string
- `z.infer<typeof schema>` makes the form data type derived from the schema automatically

### Forms in the App

| Form | Schema highlights |
|------|------------------|
| **Login** | email, password min 1 |
| **Apply** | firstName/lastName max 100, email, optional URL fields, file (separate state) |
| **Create User** | firstName, lastName, email, password min 8, role enum |
| **Edit User** | Same as create but all optional + status enum |
| **Search** | query min 3 max 500, optional minExperienceYears and skills (parsed from comma-separated string) |

### File Upload

The resume file is managed outside React Hook Form (RHF doesn't handle `File` objects natively):

```typescript
const [resumeFile, setResumeFile] = useState<File | null>(null)
const [fileError, setFileError] = useState<string>('')

function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0]
  if (!file) return

  if (!ALLOWED_TYPES.includes(file.type)) {
    setFileError('Only PDF or Word documents accepted')
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    setFileError('File must be under 10 MB')
    return
  }
  setResumeFile(file)
}
```

On submit, the file is added to a `FormData` object alongside the validated form fields.

---

## 8. Component Design System

All shared UI lives in `src/components/ui/`. Components are intentionally dumb — they receive props, render HTML, and emit callbacks. No API calls, no store access.

### Design Tokens

Colours use a custom brand palette (indigo-based) defined in `tailwind.config.ts`:

```typescript
colors: {
  brand: {
    50: '#eef2ff',  // lightest
    ...
    600: '#4f46e5', // primary action colour
    ...
    900: '#1e1b4b', // darkest
  }
}
```

### Key Components

| Component | Props summary | Usage |
|-----------|--------------|-------|
| `Button` | `variant` (primary/secondary/danger/ghost/outline), `size`, `loading`, `icon` | All interactive buttons |
| `Input` | `label`, `error`, `hint`, `leftIcon`, `rightIcon` | Form fields |
| `Badge` | `variant` (success/warning/error/info/purple), `dot` | Status indicators, skill tags |
| `Card` | `padding` (none/sm/md/lg) | Content containers |
| `Modal` | `isOpen`, `onClose`, `title` | Dialogs (create user, confirm deactivate) |
| `Pagination` | `page`, `totalPages`, `onPageChange` | List navigation |
| `StatCard` | `title`, `value`, `icon`, `trend` | Dashboard metrics |
| `EmptyState` | `icon`, `title`, `description`, `action` | Zero-state screens |
| `Spinner` | `size` | Loading indicators; `PageSpinner` for full-page |

### Sidebar Navigation

The sidebar adapts to the logged-in user's role. Admin users see the "Administration" section with user management and audit links. HR/Recruiter users see only applications, search, and dashboard.

```typescript
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/applications', label: 'Applications', icon: FileText },
  { path: '/search', label: 'Search', icon: Search },
  // Shown only to ADMIN:
  { path: '/admin/users', label: 'Users', icon: Users, adminOnly: true },
  { path: '/admin/audit', label: 'Audit Log', icon: Shield, adminOnly: true },
]
```

---

## 9. Data Fetching Patterns

### Query Keys

Query keys are structured as arrays to enable precise cache invalidation:

```typescript
['applications']                         // all applications
['applications', { page, status }]       // filtered page
['applications', id]                     // single application
['users']                                // all users
['admin', 'stats']                       // dashboard stats
['audit', { page }]                      // audit log page
```

### Mutation + Cache Invalidation

```typescript
// Creating a user invalidates the users list
const createMutation = useMutation({
  mutationFn: usersApi.create,
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
})
```

### Paginated Queries

```typescript
const [page, setPage] = useState(1)

const { data } = useQuery({
  queryKey: ['applications', { page, status, email }],
  queryFn: () => applicationsApi.getAll({ page, limit: 20, status, email }),
  placeholderData: keepPreviousData,  // keeps old data visible while new page loads
})
```

### Search Results

Search is triggered by form submission, not on every keystroke, to avoid excessive API calls:

```typescript
const [searchParams, setSearchParams] = useState<SearchQueryDto | null>(null)

const { data: results } = useQuery({
  queryKey: ['search', searchParams],
  queryFn: () => searchApi.search(searchParams!),
  enabled: searchParams !== null,  // only runs after first submit
})
```

---

## 10. Key Design Decisions

**Why Vite over Create React App?**
Vite uses native ES modules in development — no bundling step. Cold starts are near-instant and hot reload is sub-100ms. CRA uses webpack which becomes noticeably slow as the app grows.

**Why Zustand for auth instead of React Query?**
React Query is for server state (data that lives on the backend). Auth state (tokens, user object) is client-local state that needs to survive page refreshes and be synchronously readable inside the Axios interceptor before React renders. Zustand with `persist` middleware is the right tool for this.

**Why a refresh token queue in the Axios interceptor?**
Without it, if the access token expires while 5 components are fetching simultaneously, all 5 get 401s, and 5 refresh calls fire. The backend uses token rotation — the first call succeeds, the other 4 get invalid-token errors, and the user gets logged out. The queue collapses all concurrent refresh attempts into one.

**Why React Router v6 instead of TanStack Router?**
The team is more familiar with React Router. TanStack Router has excellent type safety for params/search but adds complexity. For this application's routing needs, React Router v6 with TypeScript is sufficient.

**Why `placeholderData: keepPreviousData` on paginated queries?**
Without it, navigating to page 2 shows a blank screen while loading. `keepPreviousData` keeps the page 1 data visible during the transition to page 2, making pagination feel instant.

**Why Lucide React for icons?**
Lucide provides consistent, accessible SVG icons as React components. Tree-shaken at build time — only imported icons end up in the bundle. Unlike icon fonts, they render as crisp SVGs at all sizes.
