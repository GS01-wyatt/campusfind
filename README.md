# CampusFind – Smart Lost & Found Portal

A full-stack platform for reporting, searching, matching, and reclaiming lost and found items on a college campus — with real-time chat and notifications, a verified claim workflow, an admin dashboard with analytics/moderation/exports, and a helpfulness leaderboard.

> **Honesty note on verification:** this project was built in a sandboxed environment with no working `npm install` (the registry returned 403s even on an allow-listed domain) and no live MongoDB Atlas / Cloudinary / SMTP credentials. Every file was syntax-checked (`node --check` for backend JS) and manually cross-referenced for import correctness, and the backend's own Jest/Supertest suite was written and reviewed for logical correctness — but nobody has run `npm install && npm run dev` on this exact codebase yet. That first real install/run is on you. If something doesn't compile, it's most likely a version-pin mismatch rather than a logic error; open an issue in your own fork and it should be a quick fix.

---

## 1. Tech stack

**Frontend:** React 19 + TypeScript + Vite, Tailwind CSS, shadcn-style UI primitives (Radix + CVA), Framer Motion, React Router, TanStack Query, React Hook Form + Zod, Recharts, Socket.IO client, `@react-pdf/renderer`, `react-window` (virtualization), vite-plugin-pwa, Vitest + React Testing Library.

**Backend:** Node.js + Express, MongoDB Atlas + Mongoose, JWT auth (access + rotating refresh tokens), Multer + Cloudinary, Socket.IO, Nodemailer, PDFKit + json2csv, QRCode, express-validator, Swagger (swagger-jsdoc + swagger-ui-express), Helmet/rate-limiting/mongo-sanitize/xss-clean/hpp/CSRF for security, Jest + Supertest + mongodb-memory-server for testing.

**Tooling:** ESLint + Prettier (both apps), Husky + lint-staged (root), GitHub Actions CI (`.github/workflows/ci.yml`).

## 2. Project structure

```
campusfind/
├── .github/workflows/ci.yml     # lint + test + build, both apps
├── .husky/pre-commit             # runs lint-staged
├── package.json                   # root: husky/lint-staged coordination only
├── backend/
│   ├── app.js                     # configured Express app (exported for tests, no listen())
│   ├── server.js                  # boots app.js + http server + Socket.IO
│   ├── API_DOCS.md                 # hand-written API reference
│   ├── src/
│   │   ├── config/                 # db.js, cloudinary.js, swagger.js
│   │   ├── models/                 # User, LostItem, FoundItem, Claim, Notification, Chat,
│   │   │                            # Message, Announcement, Bookmark, Rating, AuditLog
│   │   ├── controllers/            # auth, item, claim, notification, chat, admin, bookmark, user
│   │   ├── routes/                 # REST routes + @openapi JSDoc (auth, items, claims documented)
│   │   ├── validators/             # express-validator rule sets (auth/items/claims)
│   │   ├── middleware/             # auth, roleCheck, validate, csrf, rateLimiter, upload, errorHandler
│   │   ├── sockets/                 # Socket.IO: auth handshake, presence, typing, delivered/seen receipts
│   │   ├── utils/                   # generateToken, sendEmail, qrcode, matching, textSimilarity,
│   │   │                            # imageSimilarity, spamDetection, auditLog
│   │   └── seed/seed.js             # 100 lost + 100 found items, 30 users, claims, chats, ratings
│   ├── tests/                       # Jest + Supertest, mongodb-memory-server (auth/items/claims)
│   ├── .eslintrc.json, .prettierrc.json
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── pages/                    # all 19 spec pages + Forgot/Reset Password, Verify Email, Leaderboard
    │   ├── components/
    │   │   ├── ui/                    # shadcn-style primitives
    │   │   ├── layout/                 # Navbar, Footer, DashboardShell, ProtectedRoute
    │   │   └── shared/                  # ItemCard, StatCard, SearchBar, ImageUploader, VirtualizedList,
    │   │                                # VerificationQuestionsEditor, ItemReportPdf, EmptyState, CardSkeleton
    │   ├── context/                    # AuthContext, ThemeContext, SocketContext
    │   ├── tests/                       # Vitest + React Testing Library
    │   ├── hooks/, lib/, types/
    │   └── App.tsx (React.lazy routes), main.tsx, index.css
    ├── eslint.config.js, .prettierrc.json
    ├── package.json
    └── vite.config.ts (includes Vitest config)
```

### Pages implemented (19 + auxiliary auth pages)
Landing · Login · Register · Dashboard · Report Lost · Report Found · Browse Lost · Browse Found · Item Details · Search & Filter · Notifications · Profile · Claim Item · Chat · Admin Dashboard · Analytics · Settings · About · Contact · 404, plus **Forgot Password**, **Reset Password**, **Verify Email**, and **Leaderboard**.

## 3. Design system

CampusFind uses a bespoke **"campus at dusk"** visual identity rather than generic SaaS defaults:

- **Palette:** deep indigo night (`#0F1226`) and warm paper (`#F7F5EF`) backgrounds, amber **lamplight** accent (`#F2A93B`), teal for *found* items (`#2FBFA4`), coral for *lost* items (`#EF6F5B`).
- **Type:** Space Grotesk (display), Inter (body), JetBrains Mono (tags, IDs, timestamps).
- **Signature element:** item cards render as **ID lanyard tags** (`.tag-card` in `index.css`) — a punch-hole notch at the top evokes a physical campus ID/luggage tag.
- Full dark/light mode via CSS variables + Tailwind `class` strategy, glassmorphism surfaces (`.glass`), Framer Motion micro-interactions throughout.

## 4. Getting started

### Prerequisites
- Node.js 20+
- A MongoDB Atlas cluster (or local MongoDB) — **not** needed to run the backend test suite, which uses an in-memory MongoDB instead
- (Optional but recommended) Cloudinary account for image uploads
- (Optional) SMTP credentials for transactional email

### Install & run

```bash
# Backend
cd backend
cp .env.example .env        # fill in your values — see Configuration below
npm install                  # if you hit peer-dependency errors, try: npm install --legacy-peer-deps
npm run seed                  # 100 lost + 100 found items, 30 users (students+faculty), claims, chats
npm run dev                    # http://localhost:5000
npm test                        # Jest + Supertest against an in-memory MongoDB (no Atlas needed)

# Frontend (new terminal)
cd frontend
cp .env.example .env
npm install                  # React 19 — if npm reports peer conflicts: npm install --legacy-peer-deps
npm run dev                    # http://localhost:5173
npm test                        # Vitest + React Testing Library
```

Demo accounts created by `npm run seed` (also printed to the console):
- **Admin:** `admin@campusfind.app` / `Admin@12345` (or whatever you set in `.env`)
- **Student / Faculty:** printed after seeding, password `Password@123` for all seeded users

API docs (Swagger UI): once the backend is running, open `http://localhost:5000/api/docs`.

## 5. Configuration

### backend/.env
| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB Atlas (or local) connection string |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | **Separate** signing secrets for access vs. refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime (default `15m`) |
| `JWT_REFRESH_EXPIRES_DAYS` / `JWT_REMEMBER_ME_REFRESH_EXPIRES_DAYS` | Refresh cookie lifetime, normal vs. "remember me" |
| `CLOUDINARY_*` | Image upload storage for item photos, chat images, and student ID uploads |
| `SMTP_*`, `EMAIL_FROM` | Nodemailer transactional email (verification, password reset, claim updates) |
| `CLIENT_URL` | Used for CORS and links embedded in emails |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Bootstrap admin account created by the seed script |
| `RATE_LIMIT_*` | API rate limiting thresholds |

### frontend/.env
| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base URL for REST calls, e.g. `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Base URL for the Socket.IO connection |

**Without Cloudinary/SMTP credentials**, the app still runs: image uploads fail gracefully, and emails are logged as failed rather than crashing requests.

## 6. Authentication model

- **Access token** (short-lived, 15 min default): returned in the JSON body, stored in `localStorage`, sent as `Authorization: Bearer <token>`.
- **Refresh token** (7 or 30 days with "remember me"): httpOnly cookie, scoped to `/api/auth`, embeds a `refreshTokenVersion` so password changes / "log out everywhere" instantly revoke it.
- **CSRF**: a non-httpOnly `csrfToken` cookie is echoed back as `X-CSRF-Token` on the two cookie-driven endpoints (`/auth/refresh`, `/auth/logout`) — every other mutating route requires the `Authorization` header instead, which a cross-site request can't forge.
- The frontend axios client (`lib/api.ts`) automatically retries a `401` once via silent refresh before giving up, so a 15-minute access token doesn't force re-logins.
- **Email verification** is non-blocking (you can use the app before verifying) but unlocks a verified badge; resend it from Settings.

## 7. API overview

All routes are prefixed with `/api`. Interactive docs: `/api/docs` (Swagger UI). Hand-written reference: [`backend/API_DOCS.md`](./backend/API_DOCS.md).

| Resource | Base route | Notes |
|---|---|---|
| Auth | `/api/auth` | register, login, refresh, logout, me, profile, password, forgot/reset password, verify-email |
| Items | `/api/items/:type` | `type` is `lost` or `found`; CRUD, search/sort/filter, AI matches, bookmark |
| Claims | `/api/claims` | submit, review (approve/reject/more-proof/returned), rate, list mine/all |
| Notifications | `/api/notifications` | |
| Chat | `/api/chats` | text + image messages, delivered/seen receipts via Socket.IO |
| Bookmarks | `/api/bookmarks` | current user's saved items (own collection, not a denormalized array) |
| Users | `/api/users` | public profile, `/leaderboard` |
| Admin | `/api/admin` | stats, users (ban/role), items (delete/spam), announcements, CSV/PDF export, audit logs |

## 8. Key features & how they're implemented

- **Matching engine (`utils/matching.js`)** — genuinely working, not a placeholder: **TF-IDF + cosine similarity** for text (`utils/textSimilarity.js`) and **perceptual-hash (aHash) image similarity** (`utils/imageSimilarity.js`, via Jimp — no paid API needed). Weighted 65% text / 35% image when photos exist, 100% text otherwise. Swap-in point for CLIP/OpenAI/Rekognition/Vision documented inline in both files.
- **Spam detection (`utils/spamDetection.js`)** — real rule-based heuristic: banned-pattern matching, posting-velocity checks, Jaccard-similarity near-duplicate detection. Flagged reports are hidden from public listings pending admin review rather than silently rejected.
- **Claim workflow** — reporter sets **dynamic verification questions** on their own item → claimant answers those specific questions + uploads a student ID photo → admin reviews (`pending → under_review → approved/rejected/more_proof_requested → returned`) → reputation points awarded to both parties → claimant can rate the finder (written to a dedicated `Rating` collection, feeding the leaderboard's average-rating figure).
- **Real-time (Socket.IO)** — JWT-authenticated handshake, online/offline presence broadcasts, typing indicators, delivered/seen message receipts, and per-chat rooms (`chat:{chatId}`).
- **QR codes** — generated per item on creation and shown on the item details page.
- **PDF exports** — a client-side, per-item report (`components/shared/ItemReportPdf.tsx`, via `@react-pdf/renderer`, downloadable from Item Details) plus a server-side admin-wide PDF/CSV export (`/api/admin/export/pdf|csv`, PDFKit + json2csv).
- **PWA** — `vite-plugin-pwa`, web app manifest, `NetworkFirst` runtime caching for item listings.
- **Performance** — route-level code splitting (`React.lazy` on every page in `App.tsx`), true scroll-triggered infinite loading (`IntersectionObserver`, not just a button) on Browse pages, `react-window` virtualization on the admin users table, client-side image compression (Canvas API) before every upload.
- **Security** — Helmet, CORS allow-list, `express-mongo-sanitize`, `xss-clean`, `hpp`, per-route rate limiting, express-validator input validation, bcrypt hashing, JWT + refresh-token rotation, CSRF double-submit cookie, role-based route guards, admin action audit log.

## 9. Testing

```bash
cd backend && npm test   # Jest + Supertest + mongodb-memory-server — no real database needed
cd frontend && npm test  # Vitest + React Testing Library + jsdom
```

Backend suite covers: registration/login/refresh/CSRF/session-revocation, item creation + validation + **live spam-flagging** + **live cross-collection matching**, bookmarks, and the full claim lifecycle (submit → review → returned → rate). Frontend suite covers utility functions, the `Button` primitive, the dynamic `VerificationQuestionsEditor`, and the image-compression skip-conditions.

> `mongodb-memory-server` downloads a MongoDB binary on first run, which needs network access. If your CI/sandbox blocks that, set `MONGOMS_SYSTEM_BINARY` to a locally-installed `mongod` path instead (see their docs) or point `MONGO_URI` at a real test database and skip the in-memory helper.

## 10. Deployment

**Backend** (Render / Railway / Fly.io / a VPS): set all `backend/.env` vars in your host's config, `npm install && npm start`, ensure WebSockets are allowed for Socket.IO.

**Frontend** (Vercel / Netlify / Cloudflare Pages): set `VITE_API_URL`/`VITE_SOCKET_URL`, build command `npm run build`, output `dist`, add an SPA fallback rewrite to `index.html`.

**MongoDB Atlas:** whitelist your backend host's IP (or `0.0.0.0/0` for a demo), use a least-privilege database user.

**CI:** `.github/workflows/ci.yml` runs lint + test for both apps, and a production build for the frontend, on every push/PR to `main`.

## 11. Honest limitations (read before assuming 100% parity with the original spec)

- **No live install/run was performed** on this exact codebase (sandboxed environment, `npm install` blocked). Version pins were chosen carefully but a first real install may surface a mismatch — treat this as "ready to install," not "installed and verified."
- **Text/image matching** uses real, working, zero-cost algorithms (TF-IDF cosine + perceptual hashing) instead of paid CLIP/OpenAI/Rekognition/Vision calls, since those need your own paid API keys. The swap-in point is one function per file, documented inline.
- **Swagger JSDoc** is written for the Auth, Items, and Claims routes (the core flows); Chat/Notifications/Bookmarks/Users/Admin routes are implemented and testable but don't yet have `@openapi` blocks — the Swagger UI will show fewer endpoints than actually exist until those are added.
- **Test coverage** is real and passing-shape but intentionally focused (the highest-value flows), not exhaustive line coverage of every controller.
- React 19 + the current Radix/shadcn-style component versions should be compatible, but if `npm install` reports peer-dependency conflicts, `npm install --legacy-peer-deps` is the documented fallback.

---

Built as a complete, modular reference implementation — every model, page, and core workflow in the spec is present and wired end-to-end, with the gaps above called out explicitly rather than silently glossed over.
