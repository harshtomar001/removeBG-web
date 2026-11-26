# History API Frontend Integration Report

## Backend contract verified

The backend mounts the image router without an additional prefix. The history and image routes are under `/images`; only background removal is mounted under `/api/v1`.

| Method and path | Request | Authentication | Response and errors |
| --- | --- | --- | --- |
| `GET /images/history` | Optional query `page` (integer, default 1, minimum 1) and `page_size` (integer, default 20, range 1–100). | Required Bearer access token via `get_current_user`. | JSON `{ items, total, page, page_size, total_pages }`. Each item has `id` (UUID), `original_filename`, `content_type`, `size_bytes`, `status`, `model_used` (nullable), and `created_at`. `401` unauthenticated/invalid session; `422` invalid query values; `500` on an unhandled database/service error. |
| `GET /images/{image_id}` | UUID path parameter. | Required Bearer access token. | The same image metadata schema as a history item. `404` when absent or not owned by the current user; `422` for invalid UUID; `500` on an unhandled database/service error. |
| `DELETE /images/{image_id}` | UUID path parameter. | Required Bearer access token. | JSON `{ "message": "Image deleted successfully." }`. `404` when absent or not owned; `422` for invalid UUID; `500` if record or storage deletion raises. The default success status is `200`. |
| `GET /images/{image_id}/original` | UUID path parameter. | Required Bearer access token. | Original image bytes with the stored content type. `404` when the record/file is missing or not owned; `401` unauthenticated; `422` invalid UUID; `500` on an unhandled storage error. |
| `GET /images/{image_id}/processed` | UUID path parameter. | Required Bearer access token. | Processed image bytes with `Content-Type: image/png`. `404` when the record/file is missing or not owned; `401` unauthenticated; `422` invalid UUID; `500` on an unhandled storage error. |
| `POST /api/v1/remove-background` | Multipart field `file`. | Optional Bearer token. Authenticated successful processing creates a history record; guests do not. | PNG bytes; authenticated response may include `X-Image-ID`. This endpoint is how new completed records are created. |

History is ordered newest first by `created_at`, then UUID. The service filters every list, detail, file, and delete query by the authenticated user ID. The schema returns no public image URL, dimensions, error message, or separate thumbnail; image bytes must be requested from the protected original/processed endpoints. History has pagination but no search, date filtering, sorting controls, bulk-clear, or restore endpoint. A processed image is suitable for download after status `completed`; otherwise the original is available. The backend does not expose a restore operation.

The backend CORS configuration uses its configured frontend origin list, enables credentials, allows request headers/methods, and exposes `X-Image-ID`. No backend changes were required or made.

## Frontend changes

- Added `src/api/imageHistory.ts` with types matching the Pydantic response and API functions for history, record details, protected image bytes, and deletion.
- Reused the existing `apiRequest` client. It obtains the access token from the existing AuthContext provider and retains the existing refresh-cookie flow; the history service does not store or duplicate tokens.
- Replaced dashboard sample history entries with authenticated, server-paginated records. The count comes from the API’s `total` field.
- Added loading skeletons, an empty state with a background-removal link, an error state with retry, and pagination using the backend’s `total_pages`.
- Added authenticated image previews, a preview dialog, processed-image downloads (original-image fallback for non-completed records), copy, metadata display, and confirmed backend deletion. Successful deletion refreshes the current page and count.
- Removed client-only date/search filters and “Clear History” behavior because no matching backend endpoints/parameters exist.
- Updated the Privacy page’s history description to reflect the live account-scoped history API.

## Files modified

- `src/api/imageHistory.ts` (created)
- `src/dashboard/DashboardPage.tsx`
- `src/dashboard/DashboardPage.css`
- `HISTORY_API_FRONTEND_INTEGRATION_REPORT.md` (created)

## Verification

- `npx tsc -b` — passed.
- `npx eslint src/dashboard/DashboardPage.tsx src/api/imageHistory.ts` — passed.
- `npm run build` — passed.
- Backend focused unit tests: `tests/test_image_service.py` and `tests/test_image_retrieval.py` — **12 passed**. These exercise user-scoped retrieval/deletion service behavior using mocks.
- Live sign-in, image processing, refresh persistence, browser history rendering, and two-account isolation were not manually exercised in this run because the backend/frontend were not started as a live stack. Route-level tests were not run; `TestClient` route tests start the backend application lifespan, which initializes the inference model.

## Remaining limitations

- The API does not return image dimensions or public URLs. The UI fetches image bytes through authenticated endpoints and shows file size from `size_bytes`.
- Search and date filters are unavailable until the backend supports them.
- Backend deletion commits the database removal before deleting stored files. A storage cleanup error could report failure after the record itself has already been removed; the frontend refreshes after a successful delete response but cannot repair backend storage cleanup failures.
- Full end-to-end verification still needs the API and UI running with a signed-in account and at least one processed image.

## Recommended next phase

Run the frontend and backend together and verify the manual flow with a real account, including a second account to confirm isolation. If product needs require it, add backend-supported search/date filters and report image dimensions in a later API phase.
