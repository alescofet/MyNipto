## Scope
- Proceed with Security/Auth, Core Features, Frontend UX/Stability, and Mobile Packaging.
- Explicitly skip API Quality/Observability (OpenAPI, Swagger, Sentry/DataDog) and DevOps/CI pipelines for this iteration.

## Security & Auth
- Refresh token flow:
  - Add refresh token storage (Mongo collection with tokenId, userId, device info, expires, revoked flags).
  - Implement `/api/auth/refresh` with rotating refresh tokens and invalidation on logout.
  - Update login to issue short‑lived access token (e.g., 15m) + refresh token (e.g., 7d) and store via httpOnly cookie.
  - Update logout to revoke refresh token(s) for the session.
- Rate limiting:
  - Re‑enable and parameterize route limiters via env for general API and stricter auth routes (backend/server.js:37‑43, 47‑51).
- Production cookies/CORS:
  - Set `secure`, `sameSite` for cookies; restrict CORS origin by env (backend/controllers/authController.js:17‑26, backend/server.js:53‑58).

## Core Features
- Rewards UI integration:
  - Frontend: create `reward.service.ts` and a Rewards view to list, filter, accept/decline rewards; bind to backend routes (`backend/routes/rewards.js`).
  - Display weekly auto rewards with winner/loser and point difference; show status transitions.
- Analytics (initial):
  - Backend: add `GET /api/analytics/household/:id/stats?period=week|month` aggregating total tasks, completed, points, and per‑member breakdown (see PRD definitions).
  - Frontend: render summary cards and simple charts in `stats` component.
- Task automation & cron jobs:
  - Implement `node-cron` jobs controlled by `ENABLE_CRON_JOBS` to calculate next due dates and weekly reward checks (backend/.env.example:36‑38).

## Frontend UX & Stability
- Auth interceptor:
  - Detect 401/expired access token, call `/auth/refresh`, replay original request; avoid refresh storms via a single in‑flight refresh and a queued retry.
  - Store tokens in httpOnly cookie + in‑memory cache for headers.
- i18n scaffolding:
  - Introduce EN/ES for `login`, `signup`, `tasks`, `settings`; keep scope small and centralize strings.
- Testing:
  - Unit tests for `auth.service`, `auth.interceptor`, `task.service`, guards; add a smoke e2e path (login → dashboard → tasks list).

## Mobile Packaging
- Verify `mobile/build-and-copy` and `cordova run android` end‑to‑end against local API.
- Add local notification trigger (via `cordova-plugin-local-notification`) on task completion for demo.

## Deliverables
- Working refresh token lifecycle (access 15m, refresh 7d) with revoke/rotate.
- Re‑enabled rate limiting with env‑controlled thresholds.
- Rewards list UI with status actions.
- Initial household stats endpoint and basic visualization in the stats page.
- Cron‑driven task automation and weekly reward check.
- Android build running against local backend with local notifications.

## Acceptance Criteria
- 95% of protected API calls succeed with automatic token refresh and request replay.
- Rewards page shows household rewards with filters and can transition statuses.
- Stats page loads aggregates for a household with <=500 tasks in <1s locally.
- Cron jobs can be toggled via env and produce expected next‑due updates and weekly rewards.
- Android app can log in, list tasks, and show a local notification on completion.

## References
- Rate limiting toggles: `backend/server.js:37-43`, `backend/server.js:47-51`
- Cookie issuance: `backend/controllers/authController.js:17-26`
- CORS: `backend/server.js:53-58`
- Models involved: `backend/models/Household.js`, `backend/models/Task.js`, `backend/models/TaskCompletion.js`, `backend/models/Reward.js`