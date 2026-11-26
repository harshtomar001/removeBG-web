# BGRemove AI — Phase 2.1 Authentication Contract

## Verdict

**VERIFIED** — the authentication and current-user contract below is directly confirmed from the backend route handlers, Pydantic schemas, services, dependencies, settings, and database model. The runtime `/openapi.json` document was not fetched; its generated representation is marked unverified where relevant. This is a source-level contract review, not a live API test.

Only this contract document was created. No frontend or backend source, environment, or database file was modified. Phase 2.2 has not started.

## Architecture summary

`app/main.py` includes the auth and user routers at the backend root. The authentication routes are `POST /auth/register` and `POST /auth/login`; the profile endpoint is `GET /users/me`. These paths do not use the image-removal `/api/v1` prefix.

Registration hashes the submitted password and creates an active user, then returns a filtered `UserResponse`. Login accepts JSON credentials and returns a signed JWT access token. Protected profile access uses a bearer token, validates its JWT claims, then looks up the user and checks that the account remains active.

## Backend endpoint table

| Endpoint | Request | Authentication | Success | Error behavior |
|---|---|---|---|---|
| `POST /auth/register` | JSON `UserCreate` | None | 201 JSON `UserResponse` | 409 duplicate email; 422 schema validation; unexpected database exceptions are not translated by the route. |
| `POST /auth/login` | JSON `UserLogin` | None | 200 JSON `TokenResponse` | 401 invalid email/password or inactive account, with `WWW-Authenticate: Bearer`; 422 schema validation. |
| `GET /users/me` | No body | `Authorization: Bearer <access_token>` | 200 JSON `UserResponse` | 401 missing/invalid/expired token, malformed/missing subject, absent user, or inactive account. Response includes `WWW-Authenticate: Bearer`. |
| `PATCH /users/me` | JSON `{ "name": string }` | Required bearer token | 200 JSON `UserResponse` | 401 auth failure; 422 validation. |
| `DELETE /users/me` | No body | Required bearer token | 200 JSON `{ "message": "Account deleted successfully." }` | 401 auth failure. |

Evidence: `app/api/routes/auth.py` (`register`, `login`); `app/api/routes/users.py` (`get_my_profile`, `update_my_profile`, `delete_my_account`); schemas in `app/schemas/user.py` and `app/schemas/auth.py`.

## Registration contract

**VERIFIED** — `POST /auth/register`, JSON request body, no auth required. `register()` takes a `UserCreate` Pydantic model, calls `register_user()`, and declares `201 Created` with `UserResponse` as the response model.

Required fields and constraints from `app/schemas/user.py`:

- `name`: required string, 2–100 characters before service trimming.
- `email`: required valid `EmailStr`.
- `password`: required string, 8–128 characters. No additional password complexity rule is implemented.
- No optional request fields are declared. `is_active` and IDs are assigned by the backend/model, not accepted from this schema.

`register_user()` in `app/services/auth_service.py` trims and lowercases email, checks for an existing email, hashes the password, trims the name, creates the `User`, commits, and refreshes it. The model’s `is_active` default is true. The route maps duplicate email to 409 with `{"detail":"An account with this email already exists."}`. Request/schema validation errors are 422.

Registration **does not log the user in**: it returns a user object, not an access token, and does not set a cookie. A separate login request is needed.

Example request (illustrative values matching the schema):

```http
POST /auth/register
Content-Type: application/json

{
  "name": "Avery Chen",
  "email": "avery@example.com",
  "password": "correct-horse-7"
}
```

Example success body (field names and types match `UserResponse`; values are illustrative):

```json
{
  "id": "6d7e1aa5-1956-45ae-995b-d5c829464ad8",
  "name": "Avery Chen",
  "email": "avery@example.com",
  "is_active": true,
  "created_at": "2026-11-26T12:00:00Z"
}
```

The response model omits `password_hash` and `updated_at`.

## Login contract

**VERIFIED** — `POST /auth/login` accepts a Pydantic `UserLogin` request body, so the frontend must send `Content-Type: application/json`. It does **not** use `OAuth2PasswordRequestForm` or `application/x-www-form-urlencoded`.

Request fields from `app/schemas/auth.py`:

- `email`: required `EmailStr`.
- `password`: required string, 1–128 characters.
- Username is not accepted. `login_user()` normalizes email by trimming and lowercasing it before lookup.

Success is HTTP 200 and `TokenResponse` JSON:

```json
{
  "access_token": "<signed JWT>",
  "token_type": "bearer"
}
```

Example request:

```http
POST /auth/login
Content-Type: application/json

{
  "email": "avery@example.com",
  "password": "correct-horse-7"
}
```

`login_user()` in `app/services/auth_service.py` returns the same generic invalid-credentials error when the user is missing, the password does not verify, or the account is inactive. `login()` maps that to 401 `{"detail":"Invalid email or password."}` and `WWW-Authenticate: Bearer`. Invalid request fields are rejected by Pydantic with 422.

### OAuth/OpenAPI inconsistency

**VERIFIED from source:** `app/api/dependencies.py` declares `OAuth2PasswordBearer(tokenUrl="/auth/login")`, while the actual `/auth/login` route accepts `UserLogin` as JSON. This OAuth2 helper extracts bearer credentials for protected routes; it does not make the login handler accept OAuth2 form data.

**UNVERIFIED:** the generated `/openapi.json` was not fetched. The OAuth2 dependency normally contributes an OAuth2 password-flow security scheme to OpenAPI, which may suggest form-based token acquisition even though the handler is JSON. Confirm the generated schema before relying on Swagger UI's Authorize/login interaction. Frontend integration should follow the handler and send JSON.

## Current-user/profile contract

**VERIFIED** — `GET /users/me` is mounted by `app/api/routes/users.py` and requires `get_current_user` from `app/api/dependencies.py`.

Request header:

```http
Authorization: Bearer <access_token>
```

Success body is `UserResponse` (`app/schemas/user.py`):

```json
{
  "id": "6d7e1aa5-1956-45ae-995b-d5c829464ad8",
  "name": "Avery Chen",
  "email": "avery@example.com",
  "is_active": true,
  "created_at": "2026-11-26T12:00:00Z"
}
```

The route returns the current SQLAlchemy `User` through `get_user_profile()`. `UserResponse` enables `from_attributes=True`; the password hash and `updated_at` are not part of the response schema.

The dependency returns 401 with `WWW-Authenticate: Bearer` if credentials are missing or invalid; JWT decode fails (including expiry/signature failure); `sub` is missing or is not a UUID; no matching DB user exists; or the account is inactive. `PATCH /users/me` and `DELETE /users/me` share the same current-user dependency.

## JWT and password behavior

- **Signing algorithm — VERIFIED:** `app/core/config.py` defaults `JWT_ALGORITHM` to `HS256`; `create_access_token()` passes that configured algorithm to `jwt.encode()`.
- **Payload — VERIFIED:** `app/core/security.py` creates `sub` (user UUID string), `iat`, and `exp`. No other claims are added by this function.
- **Expiration — VERIFIED:** `ACCESS_TOKEN_EXPIRE_MINUTES` defaults to 30 in `app/core/config.py`; token expiration is current UTC time plus that setting. The actual deployment value is **UNVERIFIED** because runtime settings were not read and no secret/config values are reported here.
- **Validation — VERIFIED:** `decode_access_token()` uses PyJWT with the configured algorithm and requires `sub`, `iat`, and `exp`. `get_current_user()` converts `sub` to UUID, queries the user record, and rejects missing or inactive accounts.
- **Password hashing — VERIFIED:** `app/core/security.py` uses `pwdlib.PasswordHash.recommended()` and its `hash`/`verify` methods. The code comment describes the resulting hash as Argon2.
- **Statelessness — VERIFIED with qualification:** tokens are not saved in a token table or server-side session in the inspected auth implementation. The user record is fetched on every protected request, so deleting or deactivating the account invalidates access even before token expiry. No token blacklist/revocation record is implemented.
- **Refresh token — NOT IMPLEMENTED:** no refresh-token schema or route was found in the inspected API routes/schemas.
- **Logout endpoint — NOT IMPLEMENTED:** no backend logout route exists. Since the JWT is stateless, client-side token disposal would be required, but that is not implemented in this phase.
- **Token delivery/storage — VERIFIED:** login returns the token in JSON. The route does not set an HTTP-only cookie.

## Error handling table

| Scenario | Status | Body/header | Source |
|---|---:|---|---|
| Registration email already exists | 409 | `detail: "An account with this email already exists."` | `app/api/routes/auth.py` |
| Registration validation failure | 422 | FastAPI/Pydantic validation response | `UserCreate`, route body parsing |
| Login credentials invalid or account inactive | 401 | `detail: "Invalid email or password."`; `WWW-Authenticate: Bearer` | `auth.py`, `auth_service.py` |
| Login validation failure | 422 | FastAPI/Pydantic validation response | `UserLogin` |
| Missing/invalid/expired bearer token, invalid subject, missing/inactive user | 401 | `detail: "Could not validate credentials."`; `WWW-Authenticate: Bearer` | `app/api/dependencies.py` |
| Unexpected registration database failure | Not specifically mapped | Integrity errors roll back; known duplicate is translated to 409; other exceptions propagate to FastAPI’s server error handling | `app/services/auth_service.py` |

## Frontend component mapping

| Component | Current behavior | Integration mapping |
|---|---|---|
| `src/auth/auth_page.tsx` | Page wrapper, hero section, theme toggle. | Keep as presentation wrapper; no API logic. |
| `src/auth/authentication.tsx` | Sign In/Sign Up mode switch; visual username/email/password/confirmation fields; forgot-password link. | Map Sign Up `UserName` to backend `name`; send `{name,email,password}` JSON. Sign In sends `{email,password}` JSON. The email and password inputs currently have no `name` attributes or React state. |
| `src/auth/forgotpassword.tsx` | Two-step email/code/password UI currently posts to configurable legacy service paths. | FastAPI does not implement these routes. Do not repoint to invented FastAPI endpoints. |
| `src/App.tsx` | Routes `/authentication` and `/authentication/forgot-password`; no protected-route logic. Theme only is stored in localStorage under `bgremove-theme`. | Add auth state/guards only in a later approved phase; there is currently no token/auth context. |
| `src/api/client.ts` | Shared request helper supports JSON/FormData, optional bearer token, error handling, and origin restriction. | Can be reused for JSON requests and profile bearer calls. Auth service/context/token lifecycle do not yet exist. |

`src/auth/authentication.tsx` does not contain a `<form>` or `onSubmit`, does not keep email/password/name values in state, has no `required`/length validation, and has no API request. The main “Sign In” control is a styled `<div>` with no submit handler. Google/Facebook controls have no handlers. The confirm-password field is display-only. The only component state there is the selected auth mode and password visibility.

The forgot-password component uses local state and performs client-side checks (six-digit OTP and password length ≥8 plus matching confirmation), but its backend contract is not present in this FastAPI service. Its environment-selected legacy URL must remain distinct until its ownership/contract is confirmed.

## Exact integration requirements for a future phase

1. Use the configured backend origin as base. Auth endpoints are root-level `/auth/...` and `/users/me`; do not prepend `/api/v1`.
2. Registration and login bodies must be JSON with exactly the schema field names. Login uses email, not username.
3. Treat registration's 201 user response as registration only; call login separately if the desired flow is authenticated immediately after signup.
4. For protected routes, send `Authorization: Bearer <access_token>`. Do not expect a cookie, refresh token, or logout endpoint.
5. Handle 409 registration conflict, 422 validation, login 401, and protected-route 401. The login 401 intentionally does not reveal whether the email, password, or account status caused failure.
6. After login, `GET /users/me` can populate user display state and verify the token/user is still valid.
7. Keep passwords and tokens out of frontend environment files and logs. Select token storage/lifecycle only in the approved implementation phase after evaluating persistence and XSS tradeoffs.
8. Confirm generated OpenAPI behavior for the OAuth2 scheme mismatch before making Swagger-based tooling part of auth verification.

## Missing functionality and security observations

- **NOT IMPLEMENTED:** frontend registration/login API wiring, auth context/state, auth guard, user profile loading, token refresh, logout/revocation, social OAuth, email verification, password reset in FastAPI, and account recovery throttling are absent from the inspected source.
- **VERIFIED concern:** `OAuth2PasswordBearer` advertises a token URL while login is JSON-schema based, creating a likely OpenAPI/Swagger form-vs-JSON mismatch. Runtime OpenAPI output is unverified.
- **VERIFIED concern:** tokens are bearer credentials; anyone holding an unexpired token can use it until expiry or until user deletion/deactivation. There is no server-side revocation list.
- **VERIFIED concern:** `UserCreate.name` validates length before `register_user()` trims it; a string of spaces can pass the 2-character length check and be stored as an empty name. This is a schema/service inconsistency for a future backend fix; no change made in this analysis phase.
- **VERIFIED concern:** `UserResponse` exposes `is_active`, which is useful profile state but should not be treated as client-authoritative access control; the server enforces status on each request.
- **UNVERIFIED:** production CORS origin, deployed JWT expiry override, rate limiting, TLS termination, and runtime security-header configuration were not evaluated here.

## Files inspected

Backend:

- `app/api/routes/auth.py`
- `app/api/routes/users.py`
- `app/schemas/auth.py`
- `app/schemas/user.py`
- `app/services/auth_service.py`
- `app/services/user_service.py`
- `app/core/security.py`
- `app/core/config.py` (no secret values disclosed)
- `app/api/dependencies.py`
- `app/models/user.py`
- `app/main.py`
- Related auth references in `app/api`, `app/services`, `app/schemas`, and `tests`

Frontend:

- `src/auth/authentication.tsx`
- `src/auth/auth_page.tsx`
- `src/auth/forgotpassword.tsx`
- `src/App.tsx`
- `src/api/client.ts`
- Related auth/local-storage references under `src`

## Files modified

- Existing frontend/backend source files: **NONE**.
- New analysis artifact: `PHASE_2_1_AUTHENTICATION_CONTRACT.md`.

## Verification limits

Routes, schemas, password handling, token creation/validation, CORS, and router registration above were confirmed from source. No app server or OpenAPI endpoint was started/fetched. This was intentional: `app/main.py` loads the BiRefNet model in the application lifespan. No tests or live requests were run for this analysis-only phase.

**Stopped after Phase 2.1. Awaiting review/approval before Phase 2.2.**
