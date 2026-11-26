# BGRemove AI Frontend Architecture Audit

**Audit scope:** Existing frontend in this repository, compared with the backend capabilities listed in the audit request. No backend source or API schema was available in this workspace. This is an analysis report; it does not claim to validate the backend implementation.

**Audit date:** 2026-11-26

## Status labels

- **IMPLEMENTED** — observed working frontend code exists for the stated behavior.
- **PARTIALLY IMPLEMENTED** — some UI or request path exists, but an important piece is absent or not connected.
- **NOT IMPLEMENTED** — no corresponding frontend implementation was found.
- **NEEDS VERIFICATION** — a contract, runtime behavior, or backend detail cannot be established from this frontend repository and the supplied capability list.

The labels describe the current frontend unless a row explicitly describes compatibility with the supplied backend capabilities.

## 1. Executive summary

The project is a React 19, TypeScript 6, Vite single-page application. Its guest image-removal path is connected to a FastAPI-compatible `POST /api/v1/remove-background` URL and sends a multipart field named `file`; it stores the returned response body as a `Blob`, previews it, and supports client-side export. This is the only shared API service found.

Authentication is **NOT IMPLEMENTED** despite the sign-in/sign-up screen. Those controls are presentation-only: there is no submit handler, auth service, auth context, JWT storage, current-user lookup, logout implementation, or protected route. Forgot-password is a separate JSON `fetch` client pointed by default at `http://localhost:5000`; its path and payload contract do not match any auth contract in the supplied backend list and need verification.

The dashboard and history UI are **NOT IMPLEMENTED** as backend-backed account features. `/dashboard` renders local sample assets and in-memory demo entries; clearing history only clears component state. No history API service or image ID is used. The removal client discards response headers, including the supplied backend’s `X-Image-ID`.

The editor is a local browser editor operating on the current processed `Blob` (or selected original image) with Canvas export. It does not save edits or history to the backend. Shared image state is in React context; a separate IndexedDB helper stores only the latest selected/processed pair for editor recovery, not a user history.

**Recommended integration shape:** preserve the existing guest upload and local editor flow, establish a configurable API client and typed auth/image/history services, add explicit auth state and route guards, then connect authenticated processing and history using backend-provided IDs and verified schemas. No large state-management rewrite or new library is required for this scope.

## 2. Technology stack and project configuration

| Area | Observed implementation | Status |
|---|---|---|
| UI runtime | `react` and `react-dom` `^19.2.7` | IMPLEMENTED |
| Language | TypeScript `~6.0.2`; app compiler target `ES2023`, bundler resolution, `react-jsx`, `noEmit` | IMPLEMENTED |
| Build tool | Vite `^8.1.1`, `@vitejs/plugin-react` `^6.0.3` | IMPLEMENTED |
| Package manager | `package-lock.json` and npm scripts | IMPLEMENTED (npm is the repository’s lockfile/package-manager signal) |
| Routing | `react-router-dom` `^7.18.1`; `BrowserRouter`, `Routes`, `Route`, `useNavigate`, `useParams`, `Link` | IMPLEMENTED |
| UI framework | No component framework (for example MUI, Chakra, Bootstrap, Tailwind) is declared. UI is custom React and CSS. | IMPLEMENTED (custom styling) |
| Styling | Global CSS, page/component CSS, CSS variables for themes, Google Fonts linked from `index.html` | IMPLEMENTED |
| Icons | `lucide-react` and `react-icons` are used. `@icons-pack/react-simple-icons` is declared; no usage was found in `src`. | IMPLEMENTED / possible unused dependency |
| State | React `useState`, `useEffect`, context; no Redux/Zustand/query cache | IMPLEMENTED (local/context state only) |
| API | Native `fetch` wrapper in `src/api/client.ts`; a separate `fetch` in forgot-password | PARTIALLY IMPLEMENTED |
| Environment configuration | `VITE_API_URL` is read only by forgot-password. Removal API base URL is hard-coded. No `.env.example` or proxy configuration was found. | PARTIALLY IMPLEMENTED |
| Tests | No test script, test runner, test files, or testing-library dependency is declared. `build` runs `tsc -b && vite build`; `lint` runs ESLint. | NOT IMPLEMENTED (automated test suite) |

Relevant configuration:

- `package.json` — dependencies and `dev`, `build`, `lint`, `preview` scripts.
- `package-lock.json` — npm dependency lock.
- `vite.config.ts` — React plugin, dev host `0.0.0.0`, port `5173`; no API proxy.
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` — app and Vite TypeScript project references.
- `eslint.config.js` — recommended JS/TypeScript, React Hooks, and React Refresh rules.
- `index.html` — app entry metadata, remote Google Fonts, title/description.
- `README.md` — still the default React + Vite template rather than project-specific setup documentation.

No test suite was run as part of this analysis-only audit.

## 3. Frontend directory tree

```text
src/
├── App.tsx
├── App.css
├── design-system.css
├── index.css
├── main.tsx
├── api/
│   ├── backgroundRemoval.ts
│   └── client.ts
├── assets/
│   ├── after_dog.png
│   ├── arrow.svg
│   ├── arrow_down.svg
│   ├── before_dog.jpg
│   ├── dog_bf_1.jpg
│   ├── dog_checkerboard.png
│   ├── dog_checkerboard_1.png
│   ├── icon-cloud-upload.svg
│   ├── icon-shield.svg
│   ├── icon-wand.svg
│   ├── preview-after.svg
│   ├── preview-before.svg
│   ├── process_icon.svg
│   ├── shoes_after.png
│   ├── shoes_before.webp
│   ├── website_logo.jpg
│   ├── wolf_after.png
│   └── wolf_before.jpg
├── auth/
│   ├── auth_page.tsx
│   ├── authentication.tsx
│   ├── authentication.css
│   ├── forgotpassword.tsx
│   ├── ForgotPassword.css
│   ├── hero_section.tsx
│   └── hero_section.css
├── context/
│   └── SelectedImageContext.tsx
├── dashboard/
│   ├── DashboardPage.tsx
│   └── DashboardPage.css
├── editor/
│   ├── EditImagePage.tsx
│   └── EditImagePage.css
├── helper/hooks/
│   └── useClickOutside.ts
├── home/
│   ├── Home.tsx
│   ├── InfoPage.tsx
│   ├── toolbar.tsx
│   ├── main_section.tsx
│   ├── main_section.css
│   ├── feature_section.tsx
│   ├── difference_section.tsx
│   ├── process_section.tsx
│   ├── process_section.css
│   ├── footer.tsx
│   ├── footer.css
│   └── home.css
├── preview/
│   ├── PreviewPage.tsx
│   ├── ImagePreview.tsx
│   ├── ImagePreview.css
│   └── WorkspaceStatus.tsx
├── result/
│   ├── ResultPage.tsx
│   └── ResultPage.css
└── utils/
    ├── ImageUrl.ts
    ├── editorImageStorage.ts
    └── loader/
        ├── BackgroundRemovalLoader.tsx
        └── BackgroundRemovalLoader.css
```

Static files outside `src/` include `public/favicon.svg`, `public/icons.svg`, and root Vite/TypeScript/ESLint/npm configuration. There is no `src/types`, `src/services` beyond the small `api` directory, auth provider, protected-route module, or backend history module.

## 4. Page, component, and responsibility inventory

### Pages and routes

The route table is in `src/App.tsx`:

| Route | Component | Responsibility / state source | Status |
|---|---|---|---|
| `/` | `Home` | Landing page, marketing sections, upload entry point | IMPLEMENTED |
| `/authentication` | `Auth` → `Authentication` | Sign-in/sign-up presentation | PARTIALLY IMPLEMENTED (UI only) |
| `/authentication/forgot-password` | `ForgotPassword` | Email code and password reset UI; separate fetch calls | PARTIALLY IMPLEMENTED (backend contract needs verification) |
| `/features`, `/pricing`, `/faq` | `InfoPage` | Shared informational shell | IMPLEMENTED (mostly static content) |
| `/workspace/:imageName` | `PreviewPage` → `ImagePreview` | Original image preview and remove-background action; depends on context | IMPLEMENTED for guest session |
| `/result/:imageName` | `ResultPage` | Before/after, background preview, local export; depends on context | IMPLEMENTED for current in-memory result |
| `/edit/:imageName` | `EditImagePage` | Local editing tools and export; context with IndexedDB recovery fallback | IMPLEMENTED locally; persistence/history is not backend-backed |
| `/dashboard` | `DashboardPage` | Dashboard mockup with sample history entries and local filters | PARTIALLY IMPLEMENTED as design/demo only |
| Any unknown path | No catch-all route | No not-found UI was found | NOT IMPLEMENTED |

No route is protected. `/dashboard` is directly reachable without a login. The `Toolbar`’s `showDashboard` prop is passed by the dashboard page itself, not derived from an authenticated user session.

### Reusable/layout components

- `src/home/toolbar.tsx` — common top navigation, theme, login, mobile menu; can show Dashboard when `showDashboard` is true.
- `src/home/footer.tsx` — shared footer.
- `src/auth/hero_section.tsx` — split-screen auth marketing panel.
- `src/preview/WorkspaceStatus.tsx` — workspace/result status banner.
- `src/utils/loader/BackgroundRemovalLoader.tsx` — visual indeterminate processing overlay; not tied to measured server progress.
- `src/context/SelectedImageContext.tsx` — selected `File` and processed `Blob` pair.

### Home and informational content

`Home.tsx` composes `MainSection`, `FeaturesSection`, `ProcessSection`, `SeeTheDifference`, static use cases/pricing/FAQ, and `Footer`. `main_section.tsx` owns upload/drop validation, demo asset selection, rotating marketing text, and sample before/after slider. `feature_section.tsx`, `process_section.tsx`, `difference_section.tsx`, and `footer.tsx` are mostly presentational. `InfoPage.tsx` reuses the toolbar/footer for feature/pricing/FAQ paths.

### Editor, history, and profile inventory

- `EditImagePage.tsx` is an in-browser editor. It does not persist editor actions or use image/history endpoints.
- No separate backend-backed history page/service exists. `DashboardPage.tsx` uses the `starterItems` array of imported local assets and `useState`; clearing it is temporary component state.
- No profile page or current-user model/provider exists. Dashboard Profile/Privacy/Settings controls are preview interactions, not account API calls.

### Types, hooks, and utilities

Types are file-local (`BackgroundOption`, `EditState`, `HistoryItem`, etc.). There are no shared request/response DTOs. `ImageUrl.ts` creates URL-safe image slugs. `editorImageStorage.ts` stores/loads one selected and one processed blob using IndexedDB. `useClickOutside.ts` is a generic hook but no usage was found in the audited route/components.

## 5. Authentication audit

| Capability | Finding | Status |
|---|---|---|
| Sign-in UI | Email/password inputs and a visual Sign In control exist in `authentication.tsx`. Inputs are uncontrolled and not inside a submit form; the Sign In control is a `<div>` with no handler. | PARTIALLY IMPLEMENTED |
| Sign-up UI | Tabs toggle local `authMode`; username and confirm-password controls are shown in sign-up mode. No registration request, form submit, required validation, or password-match check exists. | PARTIALLY IMPLEMENTED |
| Social login | Google and Facebook buttons render icons/text but have no handlers or OAuth flow. | NOT IMPLEMENTED |
| Forgot-password | `forgotpassword.tsx` posts JSON to `/auth/forgot-password` and `/auth/reset-password` at `VITE_API_URL` or `http://localhost:5000`. It validates 6 numeric OTP characters, 8-character minimum and password equality in the browser; checks response status. | PARTIALLY IMPLEMENTED / NEEDS VERIFICATION |
| Auth form validation | Sign-in/sign-up have no React-controlled form state, submission, or validation. Browser constraints are absent for those inputs. | NOT IMPLEMENTED |
| Password confirmation | Sign-up confirmation is displayed but never compared to the password. Forgot-password does compare its two password fields. | PARTIALLY IMPLEMENTED |
| Authentication context/session | No auth context, user state, login state, refresh mechanism, or current-user query exists. | NOT IMPLEMENTED |
| JWT handling | No JWT parsing, storage, refresh, expiry handling, or Authorization header exists. | NOT IMPLEMENTED |
| Logout | No auth logout. Dashboard “Back to guest mode” only navigates to `/`. | NOT IMPLEMENTED |
| Protected routes | No route guard; dashboard/edit/result routes are not auth-protected. | NOT IMPLEMENTED |
| Guest access | Image removal UI makes a request without auth headers, consistent with the supplied guest-processing capability. | PARTIALLY IMPLEMENTED (guest only) |

**Integration consequence:** Do not treat the existing auth page, Dashboard route, or its “Back to guest mode” control as authentication evidence. Backend login/register/current-user contracts and token delivery policy must be confirmed before wiring a session.

## 6. API integration audit

### Shared client

`src/api/client.ts` hard-codes `http://127.0.0.1:8000/api/v1`. `apiRequest(endpoint, options)` calls native `fetch`, throws for non-2xx responses, attempts to parse JSON `detail`, and returns the raw `Response` on success.

Observed limitations:

- Base URL is not environment-configurable and there is no Vite proxy.
- No Authorization header/token injection, credentials policy, request cancellation, timeout, retry, correlation ID, or common network-error normalization.
- The error parser assumes a useful JSON `detail`; FastAPI may return structured validation details, and the exact backend error shapes have not been supplied.
- The shared client does not transform response bodies; each service must do so.

### Background-removal service

`src/api/backgroundRemoval.ts` creates `FormData`, appends the selected file using the key `file`, posts to `/remove-background`, and returns `response.blob()`. The caller verifies only that `blob.type` starts with `image/`.

Compatibility with the provided backend’s `POST /api/v1/remove-background` path is good for guest processing. **NEEDS VERIFICATION:** backend multipart parameter name/content-type requirements, response MIME behavior, authenticated request mechanism, CORS policy, and response semantics. The frontend drops `response.headers`, so an authenticated response’s `X-Image-ID` is lost.

### Other API-related requests

`forgotpassword.tsx` bypasses `apiRequest` and uses a separate base URL defaulting to port `5000`, JSON headers/body, `/auth/forgot-password`, and `/auth/reset-password`. These routes and payload casing (`email`, `otp`, `newPassword`) are not described in the supplied backend capability list. Mark their compatibility **NEEDS VERIFICATION**.

`DashboardPage.tsx` calls `fetch(item.image)` for its imported local sample asset to support clipboard copy. This is asset access, not a backend API service.

No services were found for register, login, current-user/profile, image history, image details, original-image retrieval, processed-image retrieval, or image deletion.

### API response transformation and cancellation

The removal service converts only the body to `Blob`; it does not return a typed result containing the blob and image ID. No `AbortController` or equivalent cancellation exists. The processing UI guards against duplicate starts with `isProcessing`, shows an indeterminate overlay, and renders errors in `ImagePreview`.

## 7. Background-removal workflow audit

1. **Select:** `MainSection.handleFile` accepts JPEG, PNG, and WebP MIME types, sets the selected `File` in context, creates a slug, and routes to `/workspace/:imageName`. The demo button wraps a bundled JPG asset in a `File` and follows the same path.
2. **Drop:** landing-page drop uses the same `handleFile`. Workspace replacement drop checks only `file.type.startsWith('image/')`, which is broader than the landing-page allowlist.
3. **Preview:** `PreviewPage` redirects to `/` if context lacks `selectedImage`; it creates/revokes an object URL. `ImagePreview` also creates/revokes its own object URL, probes image dimensions and provides zoom/fullscreen controls.
4. **Remove:** `ImagePreview.handleRemoveBackground` calls `removeBackground(image)`, checks the returned Blob MIME prefix, stores the Blob in context, and navigates to `/result/:imageName`. It shows `isProcessing`, loader, and an error string.
5. **Display:** `ResultPage` creates URLs for original and processed blobs; the before/after slider clips the processed image over the original. It offers background preview options.
6. **Export:** `ResultPage.handleDownload` composites the processed image and optional background/shadow to canvas and exports PNG/JPEG/WebP with selected quality. `EditImagePage` exports a PNG locally from its canvas, and attempts Clipboard API image write when supported.

### Workflow status

| Step | Status | Notes |
|---|---|---|
| File selection / drag-drop | IMPLEMENTED | Client MIME validation at home; no size/dimension limit. Workspace drop validation differs. |
| Preview / object URL cleanup | IMPLEMENTED | Preview and result URLs are revoked in effects. |
| Guest processing POST | PARTIALLY IMPLEMENTED | Path/base align with supplied backend; multipart field needs contract verification. |
| Authenticated processing | NOT IMPLEMENTED | No token/user state, no authenticated request. |
| Request cancellation | NOT IMPLEMENTED | No cancellation path if user leaves during processing. |
| Blob response display | IMPLEMENTED | Only caller MIME-prefix validation; no ID/header retention. |
| Before/after | IMPLEMENTED | Uses original/processed local blobs. |
| Export | IMPLEMENTED locally | No server-side export or save. Some async export errors are not surfaced in an error UI. |
| Direct route/reload recovery | PARTIALLY IMPLEMENTED | Editor has IndexedDB recovery; workspace/result rely on React context and redirect when refreshed. |

No image-processing mock is used in the primary request path; the landing page does include bundled demo assets for the marketing preview and “Try a sample image.”

## 8. Image editing and history audit

### Editor

`EditImagePage.tsx` chooses `processedImage ?? selectedImage` from context, then falls back to the last selected/processed pair in IndexedDB. It implements crop selection, brush erase/restore, rotate, horizontal flip, brightness/contrast/saturation, local effect presets, backgrounds, zoom, undo/redo, and export with Canvas. These edits are local state and local canvas work. No edit mutation is sent to FastAPI; no edited result is persisted as a backend image.

Original and processed images remain present in `SelectedImageContext` while the app session is mounted; the editor prefers the processed blob but can use the original. The latest pair is persisted in IndexedDB by `SelectedImageProvider` and `editorImageStorage.ts` for editor recovery, not as a history collection. The IndexedDB database name contains “session,” but IndexedDB itself is durable until explicitly deleted; there is no expiry or cleanup flow shown for the selected/processed keys.

**Integration impact:** define whether edit operations remain local on top of a backend-stored processed image, or whether edited outputs must be uploaded/saved. The supplied backend capability list does not mention an edit-save endpoint.

### History and dashboard

`DashboardPage.tsx` initializes `items` from a hard-coded `starterItems` list referencing local assets, uses date/age values and local search/filter state, and shows static overview counts. “Clear History” sets local React state to an empty array. Card download/copy actions use the bundled imported images. No IDs, history GET, item detail retrieval, original/processed URL retrieval, or DELETE request exists. The dashboard must be treated as a mock/design page, not a user’s backend history.

### Details and delete

Result details are derived from local `File`/`Blob` metadata (file name, dimensions from image probing, size, MIME-derived format). No backend image detail response is loaded. Dashboard overflow buttons display a toast with mock local details. No per-image deletion or server delete exists.

| Editor/history capability | Status |
|---|---|
| Editor receives current image | IMPLEMENTED (context + IndexedDB fallback) |
| Local edits and download | IMPLEMENTED |
| Edited output saved to backend | NOT IMPLEMENTED |
| Current image ID tracked | NOT IMPLEMENTED |
| Backend history populated | NOT IMPLEMENTED |
| Dashboard sample history | IMPLEMENTED as demo content only |
| Original/processed backend asset retrieval | NOT IMPLEMENTED |
| Backend details mapping | NOT IMPLEMENTED |
| Delete history record | NOT IMPLEMENTED |

## 9. Backend compatibility matrix

Assessment below uses only the backend capabilities stated in the request. Endpoint-relative prefixes and schemas not stated there remain unverified.

| Backend capability | Frontend evidence | Compatibility |
|---|---|---|
| Guest `POST /api/v1/remove-background` | `client.ts` base + `backgroundRemoval.ts` endpoint and multipart request | PARTIALLY IMPLEMENTED — URL matches; `file` field and MIME/response contract need verification. |
| Authenticated background removal, permanent storage | Same POST, but no credentials/JWT | NOT IMPLEMENTED for authenticated mode. |
| Processed PNG returned as Blob | Service returns Blob; result page expects browser-loadable image | IMPLEMENTED for body handling, but MIME assumptions should be verified. |
| Authenticated response `X-Image-ID` | Service returns only Blob; headers discarded | NOT IMPLEMENTED. |
| Registration | Sign-up tab only; no form submit/API | NOT IMPLEMENTED. |
| Login/JWT | Sign-in presentation only | NOT IMPLEMENTED. |
| Current user/profile | No service/model/page data | NOT IMPLEMENTED. |
| `GET /images/history` | Dashboard uses static `starterItems` | NOT IMPLEMENTED. Route prefix and response schema NEEDS VERIFICATION. |
| `GET /images/{image_id}` | No service or ID model | NOT IMPLEMENTED. Response schema NEEDS VERIFICATION. |
| `GET /images/{image_id}/original` | No service | NOT IMPLEMENTED. Authorization/content behavior NEEDS VERIFICATION. |
| `GET /images/{image_id}/processed` | No service | NOT IMPLEMENTED. Authorization/content behavior NEEDS VERIFICATION. |
| `DELETE /images/{image_id}` | Clear History is local-only; no per-item delete request | NOT IMPLEMENTED. Delete response/ownership behavior NEEDS VERIFICATION. |
| Password recovery endpoints | Separate port-5000 JSON fetch | NEEDS VERIFICATION — not included in supplied backend capabilities or path/payload contracts. |

### Minimal frontend data shapes required (not backend schemas)

The frontend will need TypeScript representations for:

- Auth session state: authenticated/guest, current user, and whatever token/cookie strategy the backend actually returns.
- Processing outcome: processed `Blob` plus optional image ID and source metadata. Do not assume the exact `X-Image-ID` value format until verified.
- History row/view model: ID, display metadata, timestamps and asset URLs/availability as defined by backend responses.
- Image detail/view model and original/processed asset response handling.
- API error normalization for JSON validation errors and non-JSON/blob error responses.

These are UI needs, not invented request/response contracts. Define DTO fields only after checking backend OpenAPI/schema.

## 10. Security findings

1. **No JWT is currently stored or transmitted — IMPLEMENTED finding:** the frontend has no JWT mechanism at all. This avoids a current client-side token-storage exposure, but means authenticated backend capabilities are unavailable.
2. **Hard-coded local HTTP endpoints — PARTIALLY IMPLEMENTED / deployment risk:** removal calls `http://127.0.0.1:8000`; reset calls `http://localhost:5000` by default. These do not point to a remote deployment and may be blocked as mixed content from an HTTPS production site. Configure the API origin and TLS deployment policy. No token or credential should be added until the auth transport is confirmed.
3. **Upload validation is client-only and incomplete — PARTIALLY IMPLEMENTED:** landing accepts three MIME values, workspace replacement accepts any `image/*`; neither enforces size/dimensions. MIME is user-controlled and must not substitute for server validation. Backend should enforce byte, decoded dimension/pixel, and format limits.
4. **Durable local image storage — PARTIALLY IMPLEMENTED:** `editorImageStorage.ts` stores original and processed blobs in IndexedDB and has no expiry/clear-on-logout behavior. Treat these as persistent user data; establish retention/clear behavior and avoid describing this store as session-only.
5. **No route authorization — NOT IMPLEMENTED:** `/dashboard` and future account routes are not gated. Backend remains the security boundary, but private images/profile data must not be fetched without valid auth and route/UI state should not imply access.
6. **Error detail display:** API `detail` is surfaced to the user by the shared client. Confirm backend errors never include secrets or sensitive diagnostics before passing messages through; normalize safe error messages.
7. **Clipboard and local image handling:** clipboard writes require browser permission/secure context. No remote image source is currently drawn to canvas in result/editor except user-selected local files and bundled assets; if backend returns remote URLs, verify CORS before canvas export to prevent taint/export failure.

No evidence of unsafe HTML injection (`dangerouslySetInnerHTML`) was found in the audited sources. React text rendering is used for names/messages.

## 11. Performance and accessibility findings

### Performance

- Large input and processed blobs are held in context and duplicated in IndexedDB; high-resolution images can consume substantial memory/storage. Define upload pixel/file limits and cleanup policy.
- `EditImagePage` creates full-size canvas surfaces for masks, crops and export. Peak memory can multiply by source dimensions; canvas dimensions/area should be bounded or processing moved off the main thread if real workloads require it.
- Editor export uses `canvas.toDataURL("image/png")`, which materializes a base64 string; prefer `toBlob` plus an object URL for large images. Result export already uses `toBlob`.
- Context provider creates a new value object and wrapper setters on every render. Consumers may re-render together; memoize provider value/setters if profiling shows cost.
- `MainSection` combines upload and hero animation/slider state. State changes can re-render the large landing section; split only if measured impact justifies it.
- All route components are statically imported by `App.tsx`; route-level code splitting is not configured. This may grow initial bundle as dashboard/editor features expand.
- Google Fonts are remote, and the generated site depends on network/font service availability for those faces. System fallbacks exist in CSS.

### Accessibility

- Workspace controls generally have labels and some errors/status use `role="alert"`/`role="status"`.
- Sign-in/sign-up inputs lack associated `<label>` elements, form semantics, required-state validation, and submit buttons. Password visibility icons are clickable SVGs rather than keyboard-accessible buttons.
- Sign-in control is a `<div>`; sign-up toggle uses a clickable `<span>`. Convert to semantic buttons/forms during auth integration.
- Editor crop/erase/restore rely on pointer gestures; keyboard alternatives and explicit live instructions are limited.
- Dashboard sample actions are button-labeled, but mock data/page semantics should be revisited when wired to actual records and loading/empty/error states.
- `useClickOutside` listens only to `mousedown`, not pointer/touch or Escape behavior; it is currently unused in the inspected app paths.

## 12. Technical debt and architectural risks

1. **Split service bases:** shared API at port 8000 versus password reset at port 5000; missing single source of truth.
2. **Auth UI without auth architecture:** UI may imply sign-in works but no functionality backs it. Dashboard preview should not be presented as authenticated account data.
3. **Blob-only processing contract:** losing `X-Image-ID` prevents linking a successful authenticated process to history/detail routes.
4. **Transient workflow state:** React context is the source for workspace/result; refresh loses those routes. Only editor attempts IndexedDB recovery. Route names/slugs do not identify persistent backend images.
5. **No central DTOs/services:** backend request/response shapes have nowhere canonical to live; ad hoc `fetch` in forgot-password encourages divergence.
6. **Mock dashboard content:** static images, dates, counts, and clear behavior are not data-safe foundations for an account history page.
7. **Image state can become mismatched:** `MainSection` upload sets a new selected file but does not clear `processedImage`; `PreviewPage.handleReplaceImage` does clear it. This asymmetry can leave the old processed blob paired with a new upload when beginning from the landing page.
8. **Callback duplication/dead path:** `ImagePreview` declares `onRemoveBackground`, but does not destructure/use it; `PreviewPage` supplies a callback that only navigates to result. The actual request is owned by `ImagePreview`. Remove or clarify this prop during workflow integration.
9. **Global CSS coupling:** `authentication.css` contains global resets and selectors; it is imported by auth pages and also by forgot-password. `design-system.css` has broad overrides. CSS specificity/order may couple seemingly separate routes.
10. **No not-found/error boundary:** route errors and unknown URL behavior are not explicitly handled.
11. **Documentation drift:** `README.md` is a stock Vite template and does not document API config, supported formats, authentication status, or run/test commands specific to BGRemove AI.

## 13. Prioritized integration roadmap

Roadmap uses the seven requested phases. Keep changes additive and retain the existing guest flow. Exact DTOs and auth transport are blocked on backend schema confirmation.

### Phase 1 — API client foundation

- **Status:** PARTIALLY IMPLEMENTED foundation exists; configuration/contracts are incomplete.
- **Files to create:** `src/api/types.ts` for verified shared DTOs/error types; optionally `src/api/errors.ts` if normalization warrants a separate module; `.env.example` documenting the frontend API origin.
- **Files to modify:** `src/api/client.ts`, `src/api/backgroundRemoval.ts`, `src/auth/forgotpassword.tsx`; optionally `vite.config.ts` for a dev proxy if that is the chosen setup.
- **Dependencies:** Confirm API origin, path prefix, CORS, error envelope, auth transport, and whether reset endpoints belong to this FastAPI service.
- **Tasks:** Replace hard-coded base with `import.meta.env.VITE_API_URL` plus a documented development default; keep JSON and multipart bodies distinct; centralize safe error parsing; allow `RequestInit.signal`; preserve headers on service return where needed; ensure requests use the agreed origin/path composition.
- **Expected result:** All server calls share one configurable foundation, with typed safe errors and cancellation support.
- **Acceptance criteria:** environment changes target dev/staging/prod without code edits; multipart request remains multipart (no manually set boundary); HTTP and network errors are distinguishable; no secrets are logged; FastAPI validation errors display safely.
- **Testing requirements:** unit tests for URL joining, JSON/blob error normalization and non-2xx responses; service test verifying FormData key and path; manual CORS smoke test against backend.
- **Risks:** Assuming reset paths, error body, or multipart field without OpenAPI verification can break working guest processing.

### Phase 2 — Authentication integration

- **Status:** NOT IMPLEMENTED; visual page exists only.
- **Files to create:** `src/api/auth.ts`; `src/context/AuthContext.tsx` or similarly small provider; `src/auth/ProtectedRoute.tsx` only if client route gating is required; verified auth DTOs in `src/api/types.ts`.
- **Files to modify:** `src/auth/authentication.tsx`, `src/auth/auth_page.tsx`, `src/auth/forgotpassword.tsx`, `src/App.tsx`, `src/home/toolbar.tsx`, `src/dashboard/DashboardPage.tsx`.
- **Dependencies:** Verify registration/login/current-user endpoints, request fields, token response/cookie strategy, expiration/refresh behavior, role/guest policy, logout semantics, and password-reset schema.
- **Tasks:** Convert UI into controlled semantic forms; implement server validation/error/loading; establish auth state and current-user bootstrap; use agreed secure token transport; expose login/logout callbacks; hide/show Dashboard based on actual auth state; protect private routes; retain guest landing/upload access.
- **Expected result:** A real session distinguishes guest and authenticated users; toolbar/dashboard state reflects backend identity.
- **Acceptance criteria:** valid credentials establish a session; invalid credentials show safe errors; refresh behavior follows token policy; logout clears client state and invalidates/ends session as supported; guests can still process images; private routes redirect or show access state.
- **Testing requirements:** auth service unit tests; form validation tests; route tests for guest/authenticated/expired states; integration tests using backend-supported auth fixtures; verify XSS/CSRF assumptions for selected storage/transport.
- **Risks:** Do not implement browser `localStorage` JWT persistence by default without an explicit threat-model decision. HttpOnly secure cookie versus in-memory access token depends on backend support.

### Phase 3 — Guest and authenticated image processing

- **Status:** PARTIALLY IMPLEMENTED for guest; NOT IMPLEMENTED for authenticated association.
- **Files to create:** optionally `src/api/images.ts` (or extend `backgroundRemoval.ts`) and a typed processing result in `src/api/types.ts`.
- **Files to modify:** `src/api/backgroundRemoval.ts`, `src/context/SelectedImageContext.tsx`, `src/home/main_section.tsx`, `src/preview/PreviewPage.tsx`, `src/preview/ImagePreview.tsx`, `src/result/ResultPage.tsx`.
- **Dependencies:** Verify multipart field, success response MIME, authenticated header/cookie, `X-Image-ID` exact value and CORS `Access-Control-Expose-Headers` behavior.
- **Tasks:** Return `{ blob, imageId? }` (field names/types finalized only after backend verification); pass auth using the agreed mechanism; retain ID alongside source/processed blobs; clear both processed blob and ID on a new selection in all entry paths; add max size/type validation consistent with backend; add AbortController on route change/unmount if desired.
- **Expected result:** Guest processing remains available; signed-in processing creates a durable backend record and keeps its ID for detail/history navigation.
- **Acceptance criteria:** guest response displays with no auth; authenticated request is associated to current user; returned ID survives workspace/result navigation; replacing image cannot reuse prior processed output/ID; unsupported/oversize files are rejected clearly.
- **Testing requirements:** service tests for guest/auth requests and X-Image-ID parsing; component tests for loading/success/error/replacement; backend integration tests for guest and authenticated response paths.
- **Risks:** `X-Image-ID` may be unavailable to browser JS unless CORS exposes it. Confirm before implementing client parsing.

### Phase 4 — Image history integration

- **Status:** NOT IMPLEMENTED; dashboard currently uses static sample records.
- **Files to create:** `src/api/history.ts`; verified image/history DTOs; optionally a small history view-model mapper.
- **Files to modify:** `src/dashboard/DashboardPage.tsx`, `src/home/toolbar.tsx`, `src/App.tsx`; add explicit loading/error/empty states and replace `starterItems` only after the API is connected.
- **Dependencies:** Verify history path prefix, response shape, ID type, dates/timezone, pagination/filter support, image URL behavior, and auth requirements.
- **Tasks:** Fetch history for authenticated user; map verified fields to card presentation; show real counts; filter/paginate locally only if data volume/contracts support it; remove demo sample clear semantics.
- **Expected result:** Dashboard/history displays only records returned for the current authenticated user.
- **Acceptance criteria:** guest sees existing guest UI or an intentional sign-in prompt; signed-in history reflects API records; loading/error/empty states are distinct; filters/search do not corrupt server records.
- **Testing requirements:** history service tests with verified fixtures; loading/empty/error/card tests; route access tests; integration test ensuring a newly processed authenticated image appears.
- **Risks:** Avoid assuming fields/counts/pagination or embedding auth-sensitive asset URLs before backend contract is known.

### Phase 5 — Image details and editing integration

- **Status:** PARTIALLY IMPLEMENTED locally; backend detail/asset retrieval NOT IMPLEMENTED.
- **Files to create:** optional image detail/asset service in `src/api/images.ts`; verified detail DTO and blob/response helpers.
- **Files to modify:** `src/result/ResultPage.tsx`, `src/editor/EditImagePage.tsx`, `src/context/SelectedImageContext.tsx`, and route state in `src/App.tsx`.
- **Dependencies:** Verify detail fields, original/processed endpoint auth, content types, caching/ETag policy, not-found/ownership errors, and whether edited outputs should remain local or be saved (no edit-save endpoint was supplied).
- **Tasks:** Load image by backend ID for direct routes; fetch original/processed blobs on demand; retain current client-side editor operations unless backend specifies another contract; map metadata from verified detail response; decide whether the client-side edited image replaces local view, is downloadable only, or is sent to a supported save endpoint.
- **Expected result:** Authenticated records can open after page refresh and details are sourced from backend; guest local flow stays supported.
- **Acceptance criteria:** detail route loads by ID without relying on a prior React navigation; original and processed assets are independently displayable; local edit export remains correct; unauthorized/missing record shows explicit state.
- **Testing requirements:** tests for ID-based loading and blob MIME handling; editor export tests for crop/brush/background; integration checks with authenticated asset endpoints and CORS.
- **Risks:** There is no listed backend endpoint for persisting editor output; do not imply editor changes modify the stored history record until supported.

### Phase 6 — Delete functionality

- **Status:** NOT IMPLEMENTED against backend.
- **Files to create:** no new service required if `src/api/history.ts` includes a verified delete method; otherwise add one there.
- **Files to modify:** `src/dashboard/DashboardPage.tsx`, `src/api/history.ts`, related DTO/error handling.
- **Dependencies:** Verify DELETE success status/body, ownership response, and whether delete is soft/permanent or also removes assets.
- **Tasks:** Add per-item delete action, confirmation/undo policy if selected, loading state, remove row only after successful server response, handle stale/404 records. Rename or remove “Clear History”; supplied backend only lists per-image DELETE, not bulk clear.
- **Expected result:** User can delete only their own backend record and UI remains consistent on failure.
- **Acceptance criteria:** success removes item from view and subsequent history fetch; failure preserves item and explains retry; guest cannot delete private records; destructive action is keyboard accessible.
- **Testing requirements:** service success/error tests; confirmation interaction tests; integration test for ownership and subsequent history result.
- **Risks:** Do not map current “Clear History” button to repeated deletes without product confirmation and a verified policy; API only specifies item deletion.

### Phase 7 — Error handling, security, and final testing

- **Status:** PARTIALLY IMPLEMENTED for local processing error and some form/API states; no integration test suite.
- **Files to create:** tests under a chosen test convention; optionally a route error boundary and shared API error UI module.
- **Files to modify:** API/auth/image services and forms/pages touched in prior phases; `package.json` only if adding an agreed test runner; `README.md` for setup.
- **Dependencies:** Verified backend contract, environment/CORS settings, selected test runner available in project CI.
- **Tasks:** Standardize network/HTTP/auth/validation/blob errors; distinguish retryable errors; add cancellation/loading behavior; remove stale local image state on logout/clear; document IndexedDB retention; accessibility pass; production TLS/env review; test manual and automated guest/auth flows.
- **Expected result:** Integration is observable, secure by policy, accessible, and regression-tested.
- **Acceptance criteria:** no secrets in logs/UI; no stale user images appear after logout/account switch; all route states include loading/empty/error; keyboard-only auth/editor/history flows are usable; CI runs type/build/lint and agreed tests.
- **Testing requirements:** unit, component, route, API contract and end-to-end smoke tests; run against a backend test environment with isolated users and controlled image fixtures.
- **Risks:** Avoid tests depending on localhost ports or production data; mock only stable external contracts and keep a small real backend contract suite.

## 14. Files expected to change by integration

### Existing files likely to modify

- `src/api/client.ts` — env-based API origin, shared errors, auth/cancellation options.
- `src/api/backgroundRemoval.ts` — preserve response metadata and support authenticated request.
- `src/App.tsx` — auth provider/bootstrap, route gating, guest fallback.
- `src/context/SelectedImageContext.tsx` — associate current source/result/ID consistently; clear stale result on every new upload.
- `src/home/main_section.tsx` — consistent validation and clear old processing state on new upload.
- `src/preview/PreviewPage.tsx`, `src/preview/ImagePreview.tsx` — guest/auth processing, ID propagation, cancellation and API errors.
- `src/result/ResultPage.tsx` — load by ID if route is durable; map metadata and export against loaded blobs.
- `src/editor/EditImagePage.tsx` — load original/processed asset by ID when needed; define local-edit persistence contract.
- `src/auth/authentication.tsx`, `src/auth/auth_page.tsx`, `src/auth/forgotpassword.tsx` — real forms/API integration and current-user/session UX.
- `src/dashboard/DashboardPage.tsx` — replace mock records/actions with API history/detail/delete flows.
- `src/home/toolbar.tsx` — render Dashboard only from actual auth state; functional profile/logout control if designed.
- `package.json` / `README.md` — only if test tooling or project setup docs are added.

### Likely new files (keep small and contract-driven)

- `src/api/auth.ts`
- `src/api/history.ts` and/or `src/api/images.ts`
- `src/api/types.ts` for verified shared DTOs
- `src/context/AuthContext.tsx`
- `src/auth/ProtectedRoute.tsx` if required by route UX
- `.env.example`
- Focused test files for services, auth forms, routes, processing, and history

Do not create every optional file up front. Prefer a single clear service per backend resource and add abstractions only when they reduce duplication.

## 15. Recommended testing strategy

No test runner or component-testing library is currently configured. `npm run build` provides TypeScript and production bundling checks; `npm run lint` provides ESLint checks. Recommended testing can be introduced in a deliberate first testing-tooling change (not assumed to exist):

1. **Unit/service:** API base composition, safe error parsing, auth header/cookie configuration, FormData creation, blob and image-ID response handling, history/detail/delete methods.
2. **Component:** auth validation/submission states; guest/auth processing states; file replacement clears old output; dashboard loading/empty/error/real rows; delete confirmation and result.
3. **Route:** direct navigation/refresh to guest workspace/result and authenticated dashboard/detail; protected-route behavior; logout and account switching.
4. **Integration/contract:** run against FastAPI test environment using OpenAPI-verified fixtures. Confirm multipart field, auth transport, exposed `X-Image-ID`, error envelopes, image content types, IDs, timestamps, and delete semantics.
5. **End-to-end:** one guest processing/download flow; one register/login/authenticated process/history/detail/delete flow; forgot-password only after confirming its backend paths and request schema.
6. **Accessibility/security:** keyboard-only auth/editor/history checks, password form semantics, clipboard permissions, no stale image data across users, route access, TLS and browser storage review.

Acceptance should include at least one browser-level check for the actual backend integration; compile success alone cannot validate CORS, auth transport, or binary responses.

## 16. Unresolved questions and assumptions

The following require backend/OpenAPI or product-owner confirmation before implementation:

1. What are the exact register, login, current-user, refresh, and logout routes and request/response schemas?
2. Is JWT returned to JavaScript, set as an HttpOnly cookie, or delivered another way? What are expiry/refresh/CSRF requirements?
3. Do image-history routes share `/api/v1` prefix? The request lists relative paths but does not explicitly restate the origin/prefix.
4. Does upload use multipart field `file`? Are there additional parameters or accepted formats/limits?
5. What is the exact `X-Image-ID` format, is it always included for authenticated requests, and does backend CORS expose it to browser JavaScript?
6. What are the history/detail response fields, timestamp timezone, sort order, pagination/filter contract, and image URL/access rules?
7. Do original/processed endpoints return raw image bytes, redirects, or metadata? What are their MIME and cache/authorization behaviors?
8. What status/body does DELETE return, and does delete cascade to original/processed files? Is bulk deletion supported? The supplied list only specifies per-image DELETE.
9. Are `/auth/forgot-password` and `/auth/reset-password` supported by this FastAPI backend? Are the current JSON field names (`newPassword`) correct?
10. Should client-side editor changes remain download-only, replace an existing stored record, or create a new backend record? No edit-save API was listed.
11. Should guest images be stored locally at all? The current IndexedDB pair persists beyond the tab/session; what are retention and clear-on-logout expectations?
12. What file size and decoded pixel/dimension limits should frontend mirror for early feedback (with server validation remaining authoritative)?
13. What frontend origin(s) should backend CORS allow in development/staging/production, and should the API origin be proxied by Vite locally?

**Assumption boundary:** Backend capabilities in this report are taken from the user-supplied pasted request. No request or response schema beyond the frontend’s observed calls has been invented. Any unknown contract is marked NEEDS VERIFICATION.

## Concise findings

- Guest background removal is the only shared API-backed product workflow and is close to the supplied FastAPI path; it discards the authenticated image ID header.
- Sign-in/sign-up are visual only; no JWT/session, current-user, logout, or protected routing exists.
- Forgot-password is a separate port-5000 client and must be checked against the FastAPI auth contract.
- Dashboard/history content is sample data; all history APIs and deletion are absent.
- Editor operations and exports are local; the only persistence is a durable IndexedDB copy of the current image pair.
- First integration priorities are one environment-configurable API client, verified auth state, preserving image IDs in processing results, and replacing the dashboard mock with verified history/detail endpoints.
