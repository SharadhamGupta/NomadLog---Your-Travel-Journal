# NomadLog Product Refinement Plan

**Goal:** Evolve the current feature-complete MVP into a trustworthy, enjoyable product people can return to after a trip—not a demo with extra features.

**Planning basis:** Current React/Express/MongoDB/Cloudinary implementation and the documents in `docs/`.  
**Delivery approach:** Build in vertical slices. Each phase is releasable and improves a real user outcome.

## Product bar

NomadLog is usable when a new traveler can understand the value quickly, create a beautiful journal without anxiety about losing work, safely share it, find relevant public stories, and return to their archive later.

The highest priorities are:

1. **Trust:** Data, sessions, and deletions behave predictably.
2. **First-value:** A visitor becomes a creator and publishes a first journal with minimal friction.
3. **Memory quality:** Stories and photographs look good and are easy to revisit.
4. **Discovery quality:** Search produces useful, human-feeling results rather than an empty database query.
5. **Operational readiness:** Errors are observable and releases are repeatable.

## Current-state findings

| Area | Current state | Refinement needed |
| --- | --- | --- |
| Journal lifecycle | CRUD, visibility, and Cloudinary uploads exist | Journal deletion must also remove comments/likes; image management needs UI controls. |
| Profile | Auth, profile edits, and avatar API exist | `journalCount` is hard-coded; avatar upload is not wired into the UI. |
| Discovery | Public feed, filters, search, and pagination exist | Better empty states, search relevance feedback, saved filter URL state, and seeded/demo content are needed. |
| Social | Likes/comments and ownership rules exist | Add notification strategy later; first verify counters and deletion behavior with database-backed tests. |
| Quality | Lint/build/routes tests, rate limiting, health endpoints exist | Add integration and browser tests, structured logs, real deployment, and performance/accessibility evidence. |

## Phase 6 — Trust and data integrity

**Outcome:** No user action leaves incorrect counts, orphaned records, or misleading profile data.

**Must be true**

- Deleting a journal removes its images, likes, and comments, while media-cleanup failures are visible and retryable.
- A profile shows an accurate journal count.
- Image edit, reorder, and delete controls are available to the journal owner.
- Avatar upload works from the profile screen, with clear failures when media storage is unavailable.

### Plan 6.1 — Repair lifecycle integrity

**Files:** `server/src/routes/journals.js`, `server/src/routes/users.js`, `server/src/models/Like.js`, `server/src/models/Comment.js`, `server/test/journal-lifecycle.test.js`

1. Create database-backed tests for journal deletion, covering image metadata, likes, comments, counter behavior, and private ownership.
2. Update journal deletion to remove `Image`, `Like`, and `Comment` records as one service-level operation; retain a cleanup record/log when Cloudinary deletion fails.
3. Replace the hard-coded profile count with `Journal.countDocuments({ authorId })`.

**Verify:** A test creates a journal with images, likes, and comments, deletes it as its owner, then asserts every related MongoDB record is gone; non-owners receive `404`/`403` as specified.

### Plan 6.2 — Finish media controls

**Files:** `client/src/api/client.js`, `client/src/auth/AuthPages.jsx`, `client/src/journals/JournalPages.jsx`, `client/src/App.css`

1. Add avatar selection/upload/progress/error handling to the profile UI.
2. Add gallery management to journal editing: change alt text, reorder images, delete images, and show the current cover image.
3. Guard destructive actions with confirmation and refresh client state from the server response.

**Verify:** In a browser, a user can upload an avatar, change gallery order, delete a gallery image, and refresh to see the persisted state.

## Phase 7 — A polished first journal

**Outcome:** A new user can publish a thoughtful first journal with guidance, confidence, and a good-looking result.

**Must be true**

- The first sign-in tells users what to do next instead of showing an empty profile.
- Creating a journal does not lose reasonable draft content after an accidental navigation or refresh.
- Forms help users write better entries and upload accessible images.

### Plan 7.1 — Onboarding and empty states

**Files:** `client/src/auth/AuthPages.jsx`, `client/src/journals/JournalPages.jsx`, `client/src/App.jsx`, `client/src/App.css`

1. Add a first-time profile/dashboard state with one clear action: “Create your first journal.”
2. Replace generic empty messages with purposeful states for no journals, no search results, and private archives.
3. Add contextual form hints for title, story, destination, tags, visibility, and image alt text.

**Verify:** A new account reaches journal creation within two interactions and every empty screen presents a clear next action.

### Plan 7.2 — Draft safety and journal composition

**Files:** `client/src/journals/JournalPages.jsx`, `client/src/hooks/useJournalDraft.js` (new), `client/src/App.css`

1. Persist unsaved new-journal fields to local storage under a user-scoped draft key; restore only after user confirmation.
2. Warn before navigating away from a modified form and clear the draft only after a successful publish.
3. Add character counts, image upload progress, and accessible validation summaries.

**Verify:** Refreshing an unfinished journal restores the entered draft; successful publication clears it; keyboard users can identify and fix every invalid field.

## Phase 8 — Discovery worth browsing

**Outcome:** NomadLog feels populated, intentional, and useful when a traveler arrives looking for inspiration.

**Must be true**

- Search/filter choices are shareable and survive refresh.
- Feed cards make location, author, story quality, and media obvious at a glance.
- Results remain fast and understandable as the number of journals grows.

### Plan 8.1 — Refine feed and search interaction

**Files:** `client/src/journals/JournalPages.jsx`, `client/src/App.css`, `server/src/routes/journals.js`, `server/test/discovery.test.js`

1. Synchronize query, country, tag, sort, and page to URL search parameters; debounce text input.
2. Add removable active-filter chips, a clear-all action, and result-count/loading states that do not flash stale content.
3. Test filter combinations, malformed query strings, public/private isolation, and stable pagination.

**Verify:** A copied discovery URL recreates the same feed; private journals are absent from every public query; rapid typing does not issue uncontrolled requests.

### Plan 8.2 — Curated launch content

**Files:** `server/scripts/seed.js` (new), `server/package.json`, `docs/seed-content.md` (new)

1. Create a non-production seed script with realistic users, journals, tags, locations, and image placeholders.
2. Document a small editorial content standard: useful titles, meaningful descriptions, location specificity, and alt text.
3. Keep seed data isolated from production unless explicitly enabled by an environment flag.

**Verify:** A development database can be seeded and discovery shows meaningful pagination/filter examples without external user data.

## Phase 9 — Production confidence

**Outcome:** The app can be deployed, observed, and improved safely after real people start using it.

**Must be true**

- Core behavior is proven against a real MongoDB test database and in a real browser.
- Production errors are identifiable without exposing private data.
- The deployed product meets its basic speed, accessibility, and mobile requirements.

### Plan 9.1 — Integration and browser verification

**Files:** `server/test/**/*.test.js`, `server/test/helpers/database.js` (new), `client/e2e/**/*.spec.js` (new), `package.json`, `README.md`

1. Add an isolated MongoDB test database lifecycle and test authentication, ownership, visibility, deletion, image limits, likes, and comments end-to-end at the API level.
2. Add Playwright browser tests for registration, journal publishing, discovery, and social interaction.
3. Add a single `npm.cmd run verify` command that runs lint, build, API tests, and browser tests.

**Discovery level:** Level 2. Select the browser-test tool and test-database approach before implementation.

**Verify:** The verification command passes locally and in CI; a deliberate authorization regression fails a test.

### Plan 9.2 — Deploy and observe

**Files:** `server/src/app.js`, `server/src/server.js`, `server/src/config/env.js`, `docs/launch-checklist.md`, `README.md`, deployment configuration files

1. Add structured request/error logging with request IDs and safe redaction of passwords, cookies, JWTs, and secrets.
2. Configure preview and production deployments for Vercel, Render/Railway, Atlas, and Cloudinary; add environment validation and readiness checks.
3. Run the existing launch checklist, record API p50/p95 timings, and capture mobile/desktop accessibility evidence.

**User setup:** Cloud provider accounts, production secrets, DNS/custom domain, and deployment permissions.

**Verify:** Preview deploy passes smoke test; production `/health/ready` is `200`; public site uses HTTPS and a restrictive CORS origin.

## Phase 10 — Retention, only after launch evidence

Build this phase only after observing early usage. Do not assume every social feature increases retention.

| Candidate | Evidence needed before building | First small version |
| --- | --- | --- |
| Password reset + email verification | Users cannot recover accounts or report sign-in problems | Email provider, one-time signed reset links, verified-email badge hidden from MVP scope. |
| Saved journals | Visitors repeatedly revisit the same entries | A private saved-list collection and bookmark button. |
| Follow creators | Users return to specific authors rather than places | Follow/unfollow and an “authors you follow” filter, no notification system initially. |
| Notifications | Likes/comments create repeat engagement | In-app unread activity list before email or push notifications. |
| Rich text | Authors need structured, long-form entries | A constrained editor with sanitized stored document format. |

## Execution order and dependencies

```mermaid
flowchart LR
  P6["Phase 6: Trust"] --> P7["Phase 7: First journal"]
  P6 --> P8["Phase 8: Discovery"]
  P7 --> P9["Phase 9: Production confidence"]
  P8 --> P9
  P9 --> P10["Phase 10: Retention experiments"]
```

| Wave | Plans | Why |
| --- | --- | --- |
| 1 | 6.1 | Correctness must precede more usage. |
| 2 | 6.2, 7.1 | Independent client experiences once data behavior is reliable. |
| 3 | 7.2, 8.1 | Improve creation and browsing without overlapping files where possible. |
| 4 | 8.2, 9.1 | Populate development experience and establish proof. |
| 5 | 9.2 | Deploy only after verification has substance. |
| 6 | 10 | Choose based on observed product evidence. |

## What not to add yet

- Booking, payments, marketplace, flights, or hotel APIs.
- Chat, group-trip collaboration, or full notification infrastructure.
- Video, offline sync, AI itineraries, or a generic social feed algorithm.
- Multiple databases, microservices, or an external search product before MongoDB search is demonstrably insufficient.

Those features add operational cost before NomadLog has proven that people finish journals and return to discover others.
