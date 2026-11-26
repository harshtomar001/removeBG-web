# Phase 2.2 Implementation Report

## Summary

Added a typed authentication API service using the verified Phase 2.1 backend contract and the existing shared `apiRequest()` client. The service covers registration, JSON login, and current-user lookup. It does not store tokens, change auth UI, introduce auth state, or implement protected routes.

## Files created

- `src/api/auth.types.ts` — request and response interfaces.
- `src/api/auth.ts` — three typed API functions.
- `PHASE_2_2_IMPLEMENTATION_REPORT.md` — this report.

## Files modified

- Existing source files: **NONE**.
- `src/api/client.ts` and `src/api/backgroundRemoval.ts` were inspected and reused unchanged.
- No backend files, environment files, package files, or dependencies were changed.

## Service signatures

```ts
registerUser(data: RegisterRequest): Promise<UserResponse>
loginUser(data: LoginRequest): Promise<TokenResponse>
getCurrentUser(accessToken: string): Promise<UserResponse>
```

`RegisterRequest` contains `name`, `email`, and `password`. `LoginRequest` contains `email` and `password`. `UserResponse` contains string `id`, `name`, `email`, boolean `is_active`, and ISO date-time string `created_at`. `TokenResponse` contains `access_token` and `token_type` strings.

## API endpoint mapping

| Function | Request |
|---|---|
| `registerUser` | `POST /auth/register`, JSON body, `Content-Type: application/json`; returns parsed `UserResponse` (backend status 201). |
| `loginUser` | `POST /auth/login`, JSON body, `Content-Type: application/json`; returns parsed `TokenResponse`. No form-urlencoded data or cookies. |
| `getCurrentUser` | `GET /users/me` with `accessToken` option; returns parsed `UserResponse`. |

All paths use the configured backend origin through the shared client. Errors are allowed to propagate as the existing `ApiError`; no UI messages or `fetch()` duplication were added. Registration does not automatically log the user in.

## Verification results

- **PASS** — `npx tsc -b` (TypeScript project compilation; exit 0).
- **PASS** — `npx eslint src/api/auth.ts src/api/auth.types.ts` (exit 0, no diagnostics).
- **PASS** — `npm run build` (TypeScript build and Vite production build completed).
- **NOT RUN** — focused service unit tests. `package.json` has no test script and no frontend test framework/test files are configured. Per scope, no testing framework or dependency was added.
- **NOT RUN** — live backend calls. This service layer was verified by compilation and static contract alignment; no API server was started.
- **NOT RUN** — full-project `npm run lint`. ESLint was run on the two new source files only, as required for changed code; existing unrelated violations are documented in the Phase 1.1 report.

Existing image-processing functionality was not modified: the shared client and background-removal service are unchanged.

## Unresolved issues

- No automated frontend tests currently exist; add focused unit tests when a test framework is approved or established.
- Authentication UI remains unwired by design. The functions are not yet called by Sign In or Sign Up.
- No AuthContext, token persistence, protected routes, logout, or refresh handling was added.

## Phase boundary

Implementation stopped at **Phase 2.2**. No Phase 2.3 functionality was implemented.
