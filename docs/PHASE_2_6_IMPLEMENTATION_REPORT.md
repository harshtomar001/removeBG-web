# Phase 2.6: Secure Persistent Authentication

## Status

**Implementation complete.** Focused backend tests, frontend type checking/lint/build, and offline Alembic SQL generation passed. The refresh-session migration has since been applied to the configured local PostgreSQL database. Browser reload/session behavior and a real Google account sign-in have not been manually exercised.

## Architecture decisions

- Access tokens remain JWTs and are now configured for a 15 minute lifetime. They live only in the React `AuthContext` memory.
- Refresh tokens are independent, cryptographically random opaque values. PostgreSQL stores only their SHA-256 hashes.
- Password and Google login call one shared `create_persistent_session` service, which creates an independent refresh-token family for each login/device.
- Refresh rotates the opaque token and revokes the previous row. Reuse of a rotated token revokes all still-live sessions in that token family. A family is per login, so other device sessions remain independent.
- The refresh token is sent only as an HttpOnly cookie. It is never included in a response body or frontend storage. The cookie is host-only, scoped to `/auth`, uses `SameSite=Lax`, and uses `Secure` when `ENVIRONMENT=production` or `REFRESH_COOKIE_SECURE=true`.
- Cookie-authenticated actions and login endpoints validate the `Origin` against the configured frontend allowlist. CORS uses the same allowlist with credentials enabled. The frontend and backend development URLs now both use `localhost`, keeping the host-only Lax cookie same-site.

## Database model and migration

Added `refresh_sessions` with a UUID primary key, user foreign key with cascade deletion, family ID, unique token hash, expiry/creation/revocation timestamps, and optional replacement-session reference. The migration is `a21c90f4e12b`, following the existing Google-auth migration. It creates the table and indexes for user, family, and expiration queries. It does not alter existing user rows.

The migration chain was rendered with `alembic upgrade head --sql` successfully. The configured local database reported `37c45a79ead9` before upgrade and now reports `a21c90f4e12b (head)`. No existing user rows were changed by this additive migration.

## Endpoint behavior

- `POST /auth/login` and `POST /auth/google`: issue the access token in JSON and set the refresh token as an HttpOnly cookie.
- `POST /auth/refresh`: checks Origin, validates the cookie/hash/session/expiry/account, rotates the refresh token, and returns a new access token.
- `POST /auth/logout`: checks Origin, revokes the current refresh session when present, clears the cookie with matching attributes, and does not require a valid access token.

Invalid, expired, revoked, replayed, or inactive-user refresh sessions return 401 and clear the cookie. A disallowed or missing Origin returns 403.

## Frontend flow

`AuthContext` now exposes an initialization state. Startup attempts one cookie refresh, loads `/users/me`, and keeps the new access token in memory. The dashboard route shows a short restoration state and redirects guests to authentication rather than rendering protected dashboard content first.

The centralized API client attaches the current in-memory token to API requests, shares a single refresh attempt for simultaneous 401 responses, retries an original request at most once, skips auth endpoints to prevent loops, and disables further refresh attempts after a failed refresh until a successful sign-in. Refresh uses the browser Web Locks API when available to serialize cookie rotation across tabs. The browser cookie is included for login, Google login, refresh, and logout calls.

Logout calls the backend first and clears in-memory state in all cases. If the backend is unreachable, the frontend still returns to guest mode, but the server-side session cannot be confirmed revoked until the backend is reachable.

## Google button appearance

The visible Google control inherits the previous `FcGoogle` plus `.social_btn` layout. A transparent, accessible Google Identity Services rendered button covers the same area and receives pointer/keyboard activation, preserving the larger popup flow while removing the white logo tile from the visible design.

## Files changed

Backend:

- `app/core/config.py`
- `app/main.py`
- `app/api/routes/auth.py`
- `app/services/auth_service.py`
- `app/services/refresh_session_service.py` (new)
- `app/models/refresh_session.py` (new)
- `app/models/__init__.py`
- `alembic/versions/a21c90f4e12b_add_refresh_sessions.py` (new)
- `tests/test_refresh_sessions.py` (new)
- `.env`: set `ACCESS_TOKEN_EXPIRE_MINUTES=15`; other environment values were preserved.

Frontend:

- `src/api/client.ts`
- `src/api/auth.ts`
- `src/context/AuthContext.tsx`
- `src/App.tsx`
- `src/dashboard/DashboardPage.tsx`
- `src/auth/auth_page.tsx`
- `src/auth/authentication.tsx`
- `src/auth/authentication.css`
- `src/auth/googleIdentity.ts`
- `.env.development` and `.env.example`: use `http://localhost:8000` for the backend API origin.

## Tests and checks

- Backend: `pytest tests/test_refresh_sessions.py tests/test_auth_service.py tests/test_auth_dependencies.py` — **24 passed**.
- Frontend: `npx eslint` on changed TypeScript files — **passed**.
- Frontend: `npm run build` (includes `tsc -b`) — **passed**.
- Alembic: `alembic upgrade head --sql` — **passed**, SQL generated through the new revision.
- Live PostgreSQL migration — **applied** (`a21c90f4e12b`). A read-only OpenAPI request showed `/auth/refresh` and `/auth/logout`, and a no-cookie POST to `/auth/refresh` returned the expected 401 rather than 404.
- Real Google account login, browser reload restoration, multi-tab rotation, expired access-token renewal through the running UI, and real backend logout — **not run**.

## Deployment configuration and limitations

Set `ENVIRONMENT=production` (or `REFRESH_COOKIE_SECURE=true`), serve over HTTPS, and set `FRONTEND_ORIGINS` to the exact comma-separated frontend origins before production deployment. Keep the JWT signing key secret and use the existing production settings mechanism. The local development cookie is intentionally non-Secure for HTTP, but remains HttpOnly and Origin-checked.

The current dashboard still contains sample history content; this phase only protects the existing dashboard route and does not implement server-backed history. Browser/runtime verification remains necessary to confirm the deployed origins, cookie policy, and Google flow together.
