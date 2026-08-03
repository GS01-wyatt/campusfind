# CampusFind API Documentation

Base URL: `http://localhost:5000/api` (development)

Auth: send `Authorization: Bearer <token>` header, or rely on the httpOnly `token` cookie set at login. All protected routes respond `401` if the token is missing/invalid, `403` if the role is insufficient.

---

## Auth — `/auth`

| Method | Route | Auth | Body | Description |
|---|---|---|---|---|
| POST | `/register` | – | `{ name, email, password, role?, studentId?, department?, phone? }` | Create account (role limited to student/faculty) |
| POST | `/login` | – | `{ email, password }` | Returns `{ token, user }` |
| POST | `/logout` | – | – | Clears auth cookie |
| GET | `/me` | ✅ | – | Current user profile |
| PUT | `/profile` | ✅ | `{ name?, phone?, department?, studentId?, notificationPrefs?, theme? }` | Update profile |
| PUT | `/password` | ✅ | `{ currentPassword, newPassword }` | Change password |
| POST | `/forgot-password` | – | `{ email }` | Sends reset email (silent on unknown email) |
| PUT | `/reset-password/:token` | – | `{ password }` | Resets password from emailed token |

## Items — `/items/:type` (`type` = `lost` \| `found`)

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/suggestions?q=` | – | AI-style keyword/category suggestions for the search box |
| GET | `/:type` | optional | List items; query: `page, limit, q, category, status, building, dateFrom, dateTo` |
| POST | `/:type` | ✅ | Create item; `multipart/form-data` with `images` (up to 6) + fields per the report forms |
| GET | `/:type/:id` | optional | Item detail (increments view count) |
| PUT | `/:type/:id` | ✅ owner/admin | Update item; supports appending more `images` |
| DELETE | `/:type/:id` | ✅ owner/admin | Delete item |
| PUT | `/:type/:id/status` | ✅ owner/admin | Update status (`open/matched/claimed/returned/closed`) |
| GET | `/:type/:id/matches` | – | Cross-collection match suggestions with score (0-100) |
| POST | `/:type/:id/bookmark` | ✅ | Toggle bookmark for current user |

## Claims — `/claims`

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/mine` | ✅ | Claims submitted by current user |
| GET | `/` | ✅ admin | All claims, optional `?status=` filter |
| POST | `/:type/:itemId` | ✅ | Submit claim; `multipart/form-data` with `verificationAnswers` (JSON string) + optional `studentIdImage` |
| GET | `/:id` | ✅ | Claim detail |
| PUT | `/:id/review` | ✅ admin | `{ status: "under_review"\|"approved"\|"rejected"\|"returned", adminNote? }` |
| PUT | `/:id/rate` | ✅ claimant | `{ score: 1-5, comment? }` — only after `status === "returned"` |

## Notifications — `/notifications`

| Method | Route | Description |
|---|---|---|
| GET | `/` | List + unread count |
| PUT | `/read-all` | Mark all read |
| PUT | `/:id/read` | Mark one read |
| DELETE | `/:id` | Delete notification |

## Chat — `/chats`

| Method | Route | Description |
|---|---|---|
| POST | `/` | `{ otherUserId, itemId, itemModel }` — start or fetch existing chat |
| GET | `/` | List current user's chats |
| GET | `/:id/messages` | Message history (marks incoming as read) |
| POST | `/:id/messages` | `{ text }` — sends and broadcasts via Socket.IO |

## Admin — `/admin` (all routes require `role: admin`)

| Method | Route | Description |
|---|---|---|
| GET | `/stats` | Dashboard widgets: totals, success rate, monthly graph, campus heatmap, recent activity |
| GET | `/users` | List all users |
| PUT | `/users/:id/ban` | Toggle ban status |
| PUT | `/users/:id/role` | `{ role }` |
| GET | `/items` | All lost + found items for moderation |
| DELETE | `/items/:type/:id` | Remove any item |
| PUT | `/items/:type/:id/spam` | Flag as spam |
| GET | `/announcements` | List announcements |
| POST | `/announcements` | `{ title, body, severity? }` — notifies every user + broadcasts via socket |
| GET | `/export/pdf` | Streams a PDF activity report |

## Socket.IO events

Connect with `auth: { token }` on the client.

| Event | Direction | Payload |
|---|---|---|
| `chat:join` / `chat:leave` | client → server | `chatId` |
| `chat:typing` | both | `{ chatId, userId }` |
| `message:new` | server → client | full message object |
| `notification:new` | server → client | `{ title, link? }` |
| `announcement:new` | server → client (broadcast) | announcement object |

## Error format

```json
{ "success": false, "message": "Human-readable error description" }
```
