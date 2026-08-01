# NomadLog Refinement Sprints

**Objective:** Close the gaps between the current MVP and a reliable, enjoyable public product.

Each sprint has one outcome, limited scope, and a verification gate. Do not start a later sprint until its dependency is proven.

## Sprint R1 — Correctness and clean deletion

**Outcome:** User data stays consistent when journals and social records change.

### Build

1. Replace the hard-coded profile `journalCount` with a database count.
2. Delete `Like` and `Comment` records when a journal is deleted, alongside image records and Cloudinary media cleanup.
3. Add MongoDB-backed API tests for journal deletion, ownership, private visibility, and counter safety.

### Files

- `server/src/routes/journals.js`
- `server/src/routes/users.js`
- `server/src/services/journalDeletion.js` (new)
- `server/test/helpers/database.js` (new)
- `server/test/journal-lifecycle.test.js` (new)

### Done when

- A deleted journal leaves no associated image, like, or comment records.
- Only the author can delete it.
- Profile journal counts match the database.
- Tests run against an isolated MongoDB test database.

### Dependency

MongoDB test database connection string.

---

## Sprint R2 — Finish profile and media management

**Outcome:** Users can manage the identity and images attached to their journals without touching APIs manually.

### Build

1. Add avatar upload, preview, progress, and failure handling to the profile page.
2. Add image alt-text editing, ordering, deletion, and cover-image indication to the journal editor.
3. Add confirmation dialogs and reliable UI refresh after destructive actions.

### Files

- `client/src/auth/AuthPages.jsx`
- `client/src/journals/JournalPages.jsx`
- `client/src/api/client.js`
- `client/src/App.css`

### Done when

- Users can upload/change an avatar from the profile UI.
- Journal owners can manage every gallery image and see the selected cover.
- Refreshing confirms all changes persisted.

### Dependency

R1 complete; Cloudinary development credentials configured.

---

## Sprint R3 — New-user experience and draft safety

**Outcome:** A new traveler knows what to do and does not lose an unfinished journal.

### Build

1. Add clear onboarding and purpose-built empty states for a new profile, no search results, and empty private archive.
2. Persist unsaved journal drafts locally by user and restore them only after confirmation.
3. Add unsaved-change navigation warning, validation summary, character counts, and image upload progress.

### Files

- `client/src/auth/AuthPages.jsx`
- `client/src/journals/JournalPages.jsx`
- `client/src/hooks/useJournalDraft.js` (new)
- `client/src/App.css`

### Done when

- A new account can reach journal creation in two interactions.
- Refreshing a partially completed journal offers recovery.
- Publishing clears the recovered draft.
- Keyboard users can find and resolve invalid fields.

### Dependency

R2 complete.

---

## Sprint R4 — Discovery that feels intentional

**Outcome:** Search and browsing are shareable, understandable, and useful.

### Build

1. Synchronize search/filter/sort/page state to URL parameters and debounce text search.
2. Add active filter chips, clear-all action, stable loading feedback, and improved card metadata.
3. Create non-production seed data and editorial guidance for useful launch journals.

### Files

- `client/src/journals/JournalPages.jsx`
- `client/src/App.css`
- `server/src/routes/journals.js`
- `server/scripts/seed.js` (new)
- `server/package.json`
- `docs/seed-content.md` (new)
- `server/test/discovery.test.js` (new)

### Done when

- Sharing a discovery URL reproduces the same result set.
- Rapid typing does not trigger an uncontrolled request per keystroke.
- Public/private isolation and pagination are covered by tests.
- Development discovery has enough representative content for visual QA.

### Dependency

R1 complete. R3 is recommended but not technically required.

---

## Sprint R5 — Proof through automated testing

**Outcome:** Core journeys are protected from regressions.

### Build

1. Expand database-backed API coverage for auth, visibility, uploads, social actions, and deletion cleanup.
2. Add Playwright browser tests for registration, journal publication, discovery filters, and comments.
3. Add a single verification command that runs lint, build, API tests, and browser tests.

### Files

- `server/test/**/*.test.js`
- `server/test/helpers/database.js`
- `client/e2e/**/*.spec.js` (new)
- `package.json`
- `client/package.json`
- `README.md`

### Done when

- An authorization or visibility regression fails a test.
- The main user journey runs in a real browser from registration to interaction.
- One documented command verifies the release candidate.

### Dependency

R1 complete. Select the test-database and browser-test setup before implementation.

---

## Sprint R6 — Deploy, observe, and launch

**Outcome:** Real users can use NomadLog over HTTPS and failures are actionable.

### Build

1. Add structured, redacted request/error logs and request IDs.
2. Configure Vercel, Render/Railway, MongoDB Atlas, Cloudinary, preview environments, and production environment validation.
3. Execute the smoke test, performance checks, responsive screenshots, accessibility pass, and rollback rehearsal.

### Files

- `server/src/app.js`
- `server/src/server.js`
- `server/src/config/env.js`
- `docs/launch-checklist.md`
- `README.md`
- Deployment configuration files as required by the chosen host

### Done when

- Preview and production environments pass the release verification command.
- `/api/v1/health/ready` returns `200` in production.
- The full smoke test passes on mobile and desktop.
- Rollback steps are documented and tested on preview.

### Dependency

R5 complete; production accounts, credentials, and deployment permissions.

---

## Sprint R7 — Retention experiments

**Outcome:** One evidence-backed feature gives users a reason to return.

Choose only one after observing launch behavior:

| If you observe | Build first |
| --- | --- |
| Visitors revisit the same journals | Saved journals/bookmarks |
| Users seek specific authors | Follow/unfollow creators |
| Comments/likes create return visits | In-app activity notifications |
| Authors abandon long stories | A constrained rich-text editor |

### Done when

- The selected feature has a measurable product hypothesis.
- It does not require unrelated systems such as chat or push notifications.
- Its success metric is tracked before general release.

## Recommended execution sequence

```text
R1 → R2 → R3
      ↘ R4
R1 + R4 → R5 → R6 → R7
```

Start with **Sprint R1**. It fixes correctness problems that users cannot see until they lose trust in the product.
