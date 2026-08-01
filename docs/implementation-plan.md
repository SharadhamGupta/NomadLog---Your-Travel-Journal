# NomadLog Implementation Plan

**Status:** Proposed MVP delivery plan  
**Companion documents:** `docs/architecture.md`, `docs/api-data-contract.md`  
**Planning unit:** One sprint is a focused, shippable development increment—not a fixed calendar estimate.

## 1. Delivery principles

- Build vertical slices: each sprint produces a user-visible, working path through client, API, and database where needed.
- Do not begin implementation until the PRD, architecture, and API/data contract are accepted as the MVP baseline.
- Keep `main` deployable after every sprint.
- Write integration tests for authorization, validation, data changes, and API contracts before declaring a backend feature complete.
- Use a staging/preview deployment before production. No production credentials belong in the repository.

## 2. Milestone map

```mermaid
flowchart LR
  S0["Sprint 0\nFoundation"] --> S1["Sprint 1\nIdentity & Profile"]
  S1 --> S2["Sprint 2\nJournal Creation"]
  S2 --> S3["Sprint 3\nDiscover & Search"]
  S3 --> S4["Sprint 4\nLikes & Comments"]
  S4 --> S5["Sprint 5\nQuality & Launch"]
```

| Sprint | Theme | Requires | Demo at completion |
| --- | --- | --- | --- |
| 0 | Foundation | Approved documentation | Deployed empty shell, health check, and test pipeline |
| 1 | Identity and profile | Sprint 0 | A user can register, sign in/out, and edit their profile securely |
| 2 | Journals and photos | Sprint 1 | A signed-in user can create, edit, view, and delete a journal with images |
| 3 | Discovery and search | Sprint 2 | Anyone can browse, search, filter, sort, and paginate public journals |
| 4 | Social interaction | Sprint 3 | Signed-in users can like and comment on public journals safely |
| 5 | Quality and launch | Sprints 0–4 | Responsive, accessible, production-ready MVP deployed and verified |

## 3. Target repository layout

Create this layout during Sprint 0. Exact internal component names can evolve, but API routes and contract tests must remain aligned with `api-data-contract.md`.

```text
client/
  src/
    api/             # Axios client and endpoint functions
    components/      # Reusable UI primitives and journal components
    features/        # auth, profile, journals, discovery, comments
    pages/           # Route-level pages
    styles/
    test/
server/
  src/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/        # media and journal deletion orchestration
    validators/
    app.js
    server.js
  tests/
docs/
```

## 4. Sprint 0 — Foundation

**Objective:** Establish a deployable client/API skeleton and a repeatable development environment.

### Build

1. Scaffold `client/` with React, React Router, Tailwind CSS, Axios, a base layout, route shell, theme provider, and initial light/dark theme persistence.
2. Scaffold `server/` with Express, environment validation, Helmet, configured CORS, JSON body limits, request logging, a central error handler, and `GET /api/v1/health`.
3. Add MongoDB connection configuration, test runner setup, lint/format commands, `.env.example` files, and client/API preview deployment configuration.

### Definition of done

- `client` builds successfully and renders a responsive app shell in light and dark modes.
- `GET /api/v1/health` returns `200` and a dependency-safe health response.
- The API accepts only the configured frontend origin with credentials.
- A fresh developer can configure the app from `.env.example` without receiving secrets.
- Client and server checks run in CI or a single documented local validation command.

### Verification

- Run client production build and server test/lint commands.
- Call the health endpoint locally and from a preview deployment.
- Confirm production builds do not contain database, JWT, or media-provider credentials.

### Dependencies and risks

- Requires MongoDB Atlas, Cloudinary, Vercel, and API-host accounts. Account creation and secret retrieval are manual setup items.
- Select JavaScript or TypeScript once here and use it consistently thereafter. Default: JavaScript, matching the existing PRD.

## 5. Sprint 1 — Identity and profile

**Objective:** Let a traveler securely create an account, sign in/out, and maintain their profile.

### Build

1. Implement `User` Mongoose model, unique indexes, password hashing, validation schemas, registration, login, logout, and current-session API endpoints.
2. Add JWT cookie middleware, protected-route middleware, auth rate limits, session-expiry handling, and integration tests for all authentication outcomes.
3. Build sign-up, sign-in, authenticated navigation, profile view/edit, and avatar upload UI with accessible validation and loading/error states.

### Definition of done

- Registration creates a valid account and signs the user in using an HTTP-only session cookie.
- Invalid login, expired sessions, duplicate email/username, malformed input, and unauthenticated protected requests return the contract status and error shape.
- A user can view and change allowed profile fields; password hashes and session tokens never appear in responses or logs.
- User can upload a valid avatar; invalid type/size uploads are rejected.

### Verification

- Integration-test registration, login, `/auth/me`, logout, and protected profile endpoints.
- Inspect response headers to confirm cookie flags per environment.
- Perform a keyboard-only pass through sign-up, sign-in, and profile edit flows.

### Dependencies and risks

- Depends on Sprint 0's environment configuration and MongoDB connectivity.
- Cookie CORS configuration must be tested on the deployed client/API origins, not only localhost.

## 6. Sprint 2 — Journal creation, editing, and media

**Objective:** Let an authenticated traveler safely own their travel journal from creation through deletion.

### Build

1. Implement `Journal` and `Image` models, validators, indexes, and author-only create/read/update/delete APIs.
2. Implement Cloudinary media service, multipart validation, image metadata persistence, gallery upload/reorder/delete, cover-image selection, and compensating cleanup for failed writes.
3. Build journal create/edit forms, image manager, draft-safe error states, journal detail page, and an author-only management list.

### Definition of done

- An authenticated user can create a public or private journal with all required travel metadata and up to 20 valid images.
- Only the author can change/delete their journal or its images; visitors cannot detect private journal existence.
- Image limits, 5 MB maximum, accepted formats, alt text, and cover selection follow the API/data contract.
- Journal deletion removes associated database records and requests corresponding Cloudinary cleanup.

### Verification

- Integration-test all journal/image paths, including non-owner and private-visibility cases.
- Upload valid JPEG/PNG/WebP files and verify rejection of an oversized or invalid file.
- Create, reorder, delete, and finally delete a journal in a preview environment; inspect database/media outcomes.

### Dependencies and risks

- Depends on Sprint 1 identity/authorization and configured Cloudinary credentials.
- Media deletion must be implemented in a dedicated service to avoid orphaned files.

## 7. Sprint 3 — Public discovery, search, and profiles

**Objective:** Make public journals easy to discover without exposing private content.

### Build

1. Implement public journal feed query, MongoDB text index, filter/sort/date-range validation, stable pagination, and profile journal-list endpoints.
2. Build homepage feed, search/filter controls, pagination, journal cards, public profile pages, and empty/skeleton/error states.
3. Optimize feed response shape and image delivery: select only card fields, use transformed Cloudinary URLs, lazy load images, and cap page limits.

### Definition of done

- Anonymous visitors can browse public journals 10 at a time, search supported fields, and filter by country, tag, and travel dates.
- All supported sort modes work and invalid pagination/sort inputs return validation errors.
- Private journals never appear in public feed, search, or public profiles.
- A user can retrieve their own full journal set through the authenticated `mine=true` flow.

### Verification

- Seed public/private journals and verify each query combination through integration tests.
- Confirm the UI displays loading, empty, populated, and failed request states.
- Measure API response time on representative indexed feed/search requests and record results against the `<500 ms` API target.

### Dependencies and risks

- Depends on Sprint 2 journals and data indexes.
- MongoDB text search is intentionally MVP-grade; capture relevance limitations but do not introduce an external search service yet.

## 8. Sprint 4 — Likes and comments

**Objective:** Add lightweight, reliable social interaction to public journals.

### Build

1. Implement `Like` and `Comment` models, compound unique like index, protected create/update/delete routes, ownership checks, and atomic counter updates.
2. Build like controls and comment list/composer/edit/delete UI with optimistic updates that reconcile against successful API responses.
3. Add pagination for comments and robust interaction states: sign-in prompt, disabled buttons while submitting, retryable errors, and no duplicate clicks.

### Definition of done

- A signed-in user can like/unlike a public journal; concurrent duplicate likes leave exactly one database record and a correct count.
- A signed-in user can add a comment and edit/delete only their own comment.
- Private journals cannot receive new likes/comments, and all counts remain correct after refresh.
- The UI gives immediate feedback but correctly rolls back on an API failure.

### Verification

- Integration-test duplicate like attempts, count updates, comment ownership, private-journal rejection, and deletion behavior.
- Test rapid like/unlike and comment submission in the browser to ensure controls prevent accidental duplicate actions.
- Verify comment pagination on a journal with more than one page of comments.

### Dependencies and risks

- Depends on public journal behavior from Sprint 3 and authenticated users from Sprint 1.
- WebSockets are out of scope; live updates are not required beyond the active client response and refresh correctness.

## 9. Sprint 5 — Quality, security, and launch

**Objective:** Turn the complete MVP into a trustworthy production release.

### Build

1. Complete responsive layout and visual QA across mobile, tablet, and desktop; finish dark mode, skeletons, button loaders, image placeholders, and navigation states.
2. Perform an accessibility and security hardening pass: semantic markup, keyboard navigation, labels/alt text, contrast, rate limits, input/file checks, error redaction, CORS, and production cookie settings.
3. Configure production deployment, health monitoring, structured error logging, database backup verification, a smoke-test checklist, and rollback procedure.

### Definition of done

- Primary user journeys work on current mobile and desktop browsers at the project's chosen breakpoints.
- Keyboard users can complete sign-in, create/edit a journal, discover journals, like, and comment.
- Production deployment uses HTTPS, restrictive CORS, secure cookies, environment-only secrets, and health checks.
- The release candidate passes the regression suite and documented production smoke test.

### Verification

- Capture browser screenshots for mobile, tablet, desktop, light, and dark states.
- Run automated tests, lint, production client build, and API checks against the release candidate.
- Execute the production smoke-test checklist: register, login, create public/private journals, upload images, search, like/comment, logout, and verify protected access fails after logout.
- Record p50/p95 API timings for feed, detail, search, and journal write actions; investigate any target misses before launch.

### Dependencies and risks

- Depends on every previous sprint.
- Accessibility and security checks are release requirements, not deferred polish.

## 10. Cross-sprint work items

These continue throughout the plan and should be included in the relevant pull request/task, rather than becoming a separate late-stage feature.

| Concern | Required practice |
| --- | --- |
| API contract | Update tests and this contract when an intentional endpoint behavior changes. |
| Testing | Add unit tests for validators/services and integration tests for each route/permission rule. |
| Documentation | Update setup instructions and `.env.example` whenever environment configuration changes. |
| Accessibility | Use semantic components and test keyboard states as each UI surface is added. |
| Observability | Log request failures safely; never log passwords, cookie values, JWTs, or Cloudinary secrets. |
| Performance | Avoid N+1 data fetching, paginate lists, select fields deliberately, and optimize image delivery. |

## 11. MVP release gate

NomadLog is ready to release only when all statements below are true:

- [ ] Users can register, sign in/out, and access only authorized resources.
- [ ] Users can create, update, view, and delete public/private journals and valid images.
- [ ] Public discovery, search, filters, sorts, and pagination work without leaking private journals.
- [ ] Likes and comments enforce their uniqueness and ownership rules and remain correct after refresh.
- [ ] Responsive, keyboard-accessible light and dark interfaces cover the primary paths.
- [ ] Automated tests, production builds, deployment health check, and production smoke test pass.
- [ ] Secrets are environment-managed; CORS, secure cookies, rate limits, validation, and media checks are verified in production.

## 12. Post-MVP backlog

Do not include these in the release plan unless the MVP is complete and stable:

1. Password reset and email verification.
2. Follow/follower graph, notifications, and personalized feeds.
3. Rich-text journals, draft autosave, and scheduled publishing.
4. Real-time comment/like notifications.
5. Advanced search with typo tolerance and relevance ranking.
6. Offline support, video uploads, group trips, bookings, payments, marketplace, and AI itinerary planning.
