# Phase 1.1 Implementation Review

## Final verdict

**PARTIALLY VERIFIED — BLOCKERS REMAIN**

The frontend build and lint for the changed code pass. The API client has been tightened to avoid sending authorization credentials to the legacy password service, and the result ID is now retained in session context. Full-project lint still fails on nine unrelated existing violations. Backend tests and live API requests could not be verified because pytest stalled during imports before reaching its isolated test fixtures.

## Summary

Reviewed the Phase 1 API client, background-removal path, password-recovery calls, environment files, and related preview/context/backend configuration. The FastAPI route layout remains as previously verified: background removal is under `/api/v1`; users/auth/images are at the API origin root. CORS already allows the configured local frontend origin and exposes `X-Image-ID`.

The source tree provided here has no `.git` directory at the frontend root, so a Git diff could not be retrieved. Review was performed against the current file contents and the Phase 1 report.

## File-by-file review

| File | Change/review | Findings and behavior |
|---|---|---|
| `src/api/client.ts` | Reads `VITE_API_BASE_URL`, normalizes trailing slashes, joins paths, merges headers, supports optional bearer token, and returns the `Response`. Added `ApiError` with status and response. | JSON, FormData, caller headers, and all fetch methods pass through without method-specific restrictions. It does not set Content-Type automatically, so FormData keeps its browser-generated boundary. Existing Authorization headers are preserved. Token-bearing requests are rejected if the target origin differs from the configured API origin. Error JSON `detail` is retained; non-JSON failures report status; fetch/network errors propagate. No token/password storage or logging. |
| `src/api/backgroundRemoval.ts` | Sends FormData field `file` to `/api/v1/remove-background`; returns blob, optional `X-Image-ID`, and response headers. Optional token argument is available for a later auth integration. | The path matches the backend mount. No multipart Content-Type is set. Backend PNG bytes are consumed as a Blob; the optional header is read before returning. Guest requests remain unauthenticated. |
| `src/preview/ImagePreview.tsx` | Uses the Blob for the existing flow and stores the ID in selected-image context. Clears stale output and ID before a new processing attempt. | Existing loading/error/finally behavior and navigation remain intact. Clearing stale result prevents a prior output from surviving a failed reprocess. The UI was not redesigned. |
| `src/preview/PreviewPage.tsx` | Continues to replace selected files through the shared context. | New selections now clear output and ID centrally through `setSelectedImage`; no duplicate reset code remains here. |
| `src/context/SelectedImageContext.tsx` | Adds in-memory `processedImageId`; changing the selected image clears both the processed Blob and ID. | ID is available to later flows in the current app session, but is not persisted across reloads. This does not implement authentication or history. |
| `src/auth/forgotpassword.tsx` | Uses the shared request client and optional `VITE_PASSWORD_API_BASE_URL`. | UI and payloads are preserved. `ApiError` status handling preserves the specific 429 and invalid-code/email messages; transport failures keep the connection message. Calls use the legacy service origin in development because the FastAPI backend has no reset routes. The client blocks auth headers/tokens from being sent to that different origin. |
| `.env.development` | Sets backend origin `http://127.0.0.1:8000` and legacy reset origin `http://localhost:5000`. | Contains configuration only; no passwords, secrets, or tokens. |
| `.env.example` | Documents the same two variables and that the password service is optional/legacy. | Example values are non-secret local development addresses. |
| `.gitignore` | Ignores `.env*` while allowing `.env.example`. | Local `.env.development` is now excluded by ignore rules; the sample remains trackable. |

## API client audit

- **Base URL:** Uses Vite `VITE_API_BASE_URL`, strips trailing slashes, and handles route strings with or without a leading slash. It has no hardcoded localhost fallback in the client.
- **Requests:** Supports GET/POST/PATCH/DELETE and arbitrary `RequestInit` options. JSON callers set JSON headers explicitly; multipart callers pass FormData untouched. Caller headers are copied with `Headers`; Authorization is not overwritten if already provided.
- **Authorization safety:** If a token or Authorization header is present, the resolved request origin must match the configured API origin. The password recovery service is a separate origin and receives no auth data.
- **Responses/errors:** Successful calls return the original `Response`, exposing headers and status. Non-success JSON errors use `detail` when available, object details are serialized, and non-JSON errors keep a status message. `ApiError` retains status/response. Network errors are not caught by the client.
- **Secrets:** No passwords or JWTs are stored in local storage, embedded in env configuration, or logged. Vite variables are public build-time configuration; they must not contain credentials.

## Background-removal integration audit

1. Upload selection is handled by the existing preview page and selected-image context.
2. The service creates FormData and appends the exact field name `file`.
3. It posts to the verified `POST /api/v1/remove-background` path.
4. Backend success is PNG bytes; the service calls `response.blob()`.
5. The service returns `X-Image-ID` and all response headers alongside the Blob.
6. `ImagePreview` stores the Blob and ID in app context, then navigates to the existing result route.
7. Guest requests remain valid because the token is optional and omitted by current UI callers.
8. Later authenticated callers can pass a token to the service and read the in-memory ID. Authentication is not implemented here.
9. The selected-image setter and the processing start both clear stale output/ID, including replacement and failed reprocessing cases.

No direct network test completed, so multipart transmission, actual CORS response exposure, and PNG rendering against a running backend are source-verified but not live-verified.

## Password recovery audit

The backend source does not declare `/auth/forgot-password` or `/auth/reset-password`. The frontend therefore retains the separately configurable legacy service origin rather than inventing FastAPI routes. Development points that variable to the prior port 5000 service. If that service is unavailable, the current UI catches the network error and shows its existing connection message. HTTP 429 and other service errors retain the existing user-facing messages. The UI, inputs, steps, and payloads are unchanged.

## Environment and CORS audit

- `VITE_API_BASE_URL` is the correct Vite variable and is set to the FastAPI origin, without the removal route prefix.
- `.env.example` documents configuration; `.env.development` contains only local URLs and is now ignored by `.gitignore`.
- Backend CORS allows `http://localhost:5173` and `http://127.0.0.1:5173`, and exposes `X-Image-ID`. No backend changes are required for these origins.
- Other frontend origins (different port, LAN hostname/IP, or production domain) are not verified or allowed by the current backend config.

## Bugs discovered and fixes applied

1. **Authorization could be directed to a caller-supplied external base URL.** The client now rejects authorization-bearing requests whose origin differs from the configured API origin and does not overwrite an existing Authorization header.
2. **Routing password recovery through the shared client changed its errors.** The old fetch returned 429/4xx responses for the component to handle; the shared client throws for non-2xx. Added `ApiError` status metadata and mapped failures back to the recovery UI’s existing rate-limit and invalid-code/email messages.
3. **The image ID was returned by the API service but discarded by the preview.** Added a session-context field/setter and store the optional ID. It clears when the selected image changes or processing restarts.
4. **Local `.env.development` was not ignored.** Added `.env*` ignore rule with `.env.example` exception.
5. **Initial review build found TypeScript parameter properties incompatible with `erasableSyntaxOnly`.** Replaced them with explicit fields; the final build passes.

## Commands and actual results

- `npm run build` — final run **passed** (`tsc -b` and Vite production build). An earlier run after the first `ApiError` edit failed with TS1294; the implementation was corrected and final run passed.
- `npm run lint` — **failed**, 9 errors in `src/editor/EditImagePage.tsx` and `src/home/main_section.tsx` (React set-state-in-effect and ref access rules). These unrelated files were not changed.
- `npx eslint src/api/client.ts src/api/backgroundRemoval.ts src/preview/ImagePreview.tsx src/preview/PreviewPage.tsx src/context/SelectedImageContext.tsx src/auth/forgotpassword.tsx` — **passed** (exit 0, no diagnostics).
- `package.json` scripts — no `test` script or frontend test runner is present.
- Backend command attempted: `.\.venv-ai\Scripts\python.exe -m pytest tests/test_remove_background_routes.py tests/test_auth_dependencies.py tests/test_image_routes.py tests/test_image_retrieval.py -q` — **stalled with no output and was interrupted**.
- Backend command attempted: `.\.venv-ai\Scripts\python.exe -m pytest tests/test_remove_background_routes.py -q` — **also stalled with no output and was interrupted**. The route test itself builds an isolated FastAPI app, overrides `get_db` and `get_optional_current_user`, and replaces the model manager with a fake model, so it avoids the main app lifespan/model load once fixtures run. The stall occurred before any test output, during import/collection; the ML-related module imports remain the likely blocker. The full `python -m pytest tests/ -v` suite was not run after the focused runs demonstrated the stall.
- Git diff command — unavailable because the supplied frontend root has no `.git` directory.

## Remaining limitations

- Live FastAPI calls and browser CORS/header behavior remain unverified.
- Backend pytest imports stall before isolated route fixtures execute.
- Full lint remains red for nine unrelated existing errors.
- The legacy password reset service origin and availability must be confirmed separately; its routes are absent from FastAPI.
- Processed image ID currently lives only in in-memory app context and is cleared on new input. It is suitable for same-session follow-on work, not reload persistence.
- Auth screens, token lifecycle, history, and image-management frontend calls remain intentionally unimplemented.

## Recommendation

Resolve the backend test import stall and verify one guest upload against a running backend before Phase 2. Confirm the expected legacy reset service URL. Then Phase 2 can integrate registration/login and pass tokens through the existing client without changing the API foundation.
