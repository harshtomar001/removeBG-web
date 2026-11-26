# Phase 1 API Integration Report

## Status

**PARTIALLY COMPLETE.** The shared API client, environment configuration, and background removal integration are in place. The frontend builds successfully. Backend test execution and live multipart/header verification could not be completed in this environment, and password reset routes are absent from the inspected FastAPI backend.

## Backend contracts verified from source

The FastAPI app includes background removal at `/api/v1`; auth, users, and images are mounted at the backend root. Thus `VITE_API_BASE_URL` is the backend origin (for example `http://127.0.0.1:8000`), with route prefixes kept in each endpoint path.

All JSON errors below use FastAPI's `{"detail": ...}` shape unless stated otherwise. Malformed request bodies and invalid path/query values produce FastAPI validation responses (422). Authenticated routes use `Authorization: Bearer <access_token>`.

| Operation | Method and URL | Request | Auth | Success response | Errors and response headers |
|---|---|---|---|---|---|
| Registration | `POST /auth/register` | JSON `{name,email,password}`. Name 2–100 chars, valid email, password 8–128 chars. | None | 201 JSON `UserResponse`: `{id: UUID, name, email, is_active, created_at}` | 409 duplicate email; 422 validation. JSON content type. |
| Login | `POST /auth/login` | JSON `{email,password}`. Valid email; password 1–128 chars. | None | 200 JSON `{access_token, token_type: "bearer"}` | 401 invalid credentials, with `WWW-Authenticate: Bearer`; 422 validation. JSON content type. JWT is HS256; subject is user UUID, with issued-at and expiry claims (default expiry 30 minutes, configurable). |
| Current profile | `GET /users/me` | No body | Required | 200 `UserResponse` as above | 401 invalid/missing/inactive user token, `WWW-Authenticate: Bearer`; JSON content type. |
| Update profile | `PATCH /users/me` | JSON `{name}` (2–100 chars) | Required | 200 `UserResponse` | 401; 422 validation. JSON content type. |
| Delete account | `DELETE /users/me` | No body | Required | 200 JSON `{message: "Account deleted successfully."}` | 401. JSON content type. |
| Background removal | `POST /api/v1/remove-background` | `multipart/form-data`, required file field `file`. Maximum 15 MiB; decoded formats JPEG, PNG, WebP. | Optional bearer; guests allowed. A supplied invalid token returns 401. | 200 PNG bytes (`Content-Type: image/png`), `Content-Disposition: attachment; filename="background_removed.png"`. Authenticated saved images also return `X-Image-ID` (UUID); guests do not. | 400 empty/missing filename/invalid or corrupt image; 413 too large; 415 unsupported decoded format; 401 bad token; 500 inference/persistence failure. JSON errors use `detail`. |
| Image history | `GET /images/history?page=1&page_size=20` | Query: page ≥1, page_size 1–100 | Required | 200 JSON `{items: ImageResponse[], total, page, page_size, total_pages}`. Each item: `{id, original_filename, content_type, size_bytes, status, model_used, created_at}`. | 401; 422 invalid query. JSON content type. |
| Image details | `GET /images/{image_id}` | UUID path | Required | 200 `ImageResponse` as above | 401; 404 `{detail:"Image not found."}`; 422 invalid UUID. JSON content type. |
| Original image retrieval | `GET /images/{image_id}/original` | UUID path | Required | 200 original bytes, `Content-Type` is stored original type | 401; 404 image/file missing; 422 invalid UUID. No custom download disposition header is set. |
| Processed image retrieval | `GET /images/{image_id}/processed` | UUID path | Required | 200 processed bytes, `Content-Type: image/png` | 401; 404 image/file missing; 422 invalid UUID. No custom download disposition header is set. |
| Image deletion | `DELETE /images/{image_id}` | UUID path | Required | 200 JSON `{message: "Image deleted successfully."}` | 401; 404 image not found/not owned; 422 invalid UUID. JSON content type. |

The `ImageResponse` fields are backed by the `images` table. Image lookup/deletion is scoped to the authenticated user. Authenticated background-removal saves the original and processed files; guest processing does not persist them.

No forgot-password or reset-password route is declared in the inspected routers. The current password recovery UI targets `/auth/forgot-password` and `/auth/reset-password`; those calls require a separate service configured through `VITE_PASSWORD_API_BASE_URL` until the backend contract changes.

## OpenAPI and CORS

The `/openapi.json` endpoint was not fetched from a running server. Starting the app invokes the lifespan handler, which loads the BiRefNet inference model. I inspected route handlers and Pydantic schemas directly instead of launching that heavyweight startup. The app source confirms CORS allows `http://localhost:5173` and `http://127.0.0.1:5173`, allows credentials, methods, and headers, and exposes `X-Image-ID`. No backend CORS change was needed for those frontend origins. A different origin (for example a LAN IP or another port) is not covered by the current allowlist.

## Frontend files inspected

- `src/api/client.ts`, `src/api/backgroundRemoval.ts`
- `src/auth/authentication.tsx`, `src/auth/forgotpassword.tsx`
- `src/dashboard/DashboardPage.tsx`, `src/editor/EditImagePage.tsx`
- `src/preview/ImagePreview.tsx`, `src/result/ResultPage.tsx`
- `src/context/SelectedImageContext.tsx`, `src/App.tsx`, `vite.config.ts`, `package.json`

The app's existing background-removal workflow stores the returned blob in the selected-image context. Dashboard/history is currently local/mock state, and auth forms are not wired to the backend; neither was implemented as requested.

## Files modified

- `src/api/client.ts`
- `src/api/backgroundRemoval.ts`
- `src/preview/ImagePreview.tsx`
- `src/auth/forgotpassword.tsx`
- `.env.development`
- `.env.example`
- `docs/PHASE_1_API_INTEGRATION_REPORT.md`

## Changes made

- Replaced the hardcoded API origin with `VITE_API_BASE_URL`; `.env.development` supplies the local backend origin and `.env.example` documents the settings. No credentials or tokens are stored in env files.
- Kept one shared `apiRequest` implementation for JSON and multipart calls. It preserves existing `detail` error handling and `Response` access, accepts caller headers and an optional bearer token, and does not set `Content-Type` automatically (so browser multipart boundaries remain valid).
- Updated background removal to call the verified `/api/v1/remove-background` route, preserve response headers, and return both the processed blob and optional `X-Image-ID`. The existing preview flow continues using the blob.
- Moved the existing password-recovery fetch through the same client and made its separate legacy service origin configurable. Backend support for the reset calls remains unresolved.
- Backend files were not modified: the requested dev origins and exposed image ID header are already configured.

## Verification results

- `npm run build` — **passed** (`tsc -b` and Vite production build completed).
- `npm run lint` — **failed** with 9 existing rule violations in `src/editor/EditImagePage.tsx` and `src/home/main_section.tsx` (React set-state-in-effect/ref access). No files from those areas were changed for this task.
- Frontend test script — **not present** in `package.json`; no frontend test runner is installed.
- Backend focused pytest run (`test_remove_background_routes.py`, `test_auth_dependencies.py`, `test_image_routes.py`, `test_image_retrieval.py`) — **not completed**. Import/startup stalled without test output; the run was interrupted. A retry limited to `test_remove_background_routes.py` also stalled without output and was interrupted. No passing test result is claimed.
- Live API checks — **not run** because the backend server was not started (its startup loads the inference model). Thus actual browser multipart upload, error propagation, exposed response-header access, and runtime env resolution remain unverified. Build-time env typing and compilation passed.

## Remaining integration issues

- Password reset endpoints are not implemented in the inspected FastAPI backend. Configure `VITE_PASSWORD_API_BASE_URL` to the existing reset service, or add a backend contract in a later phase.
- Authentication forms, history/dashboard data, image details/retrieval/deletion, and image editor persistence remain unintegrated by design.
- Configure `VITE_API_BASE_URL` for the deployment environment. The current CORS allowlist only includes the two local Vite origins above.
- Backend test/runtime checks should be repeated in an environment where the ML-related imports complete and the backend can run safely.

## Recommended next phase

After the backend reset-service contract and test environment are confirmed, integrate registration/login/profile and token lifecycle. Then implement history and image-management calls against the verified `/images` endpoints. This work was not started in Phase 1.
