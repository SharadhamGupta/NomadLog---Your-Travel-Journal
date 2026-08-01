# NomadLog Launch Checklist

## Environment and deployment

- [ ] Production API has `NODE_ENV=production`, a strong `JWT_SECRET`, MongoDB Atlas URI, Cloudinary credentials, and the exact `CLIENT_ORIGIN`.
- [ ] Frontend has the production `VITE_API_BASE_URL` and no server secrets.
- [ ] API and frontend are served over HTTPS.
- [ ] MongoDB Atlas backups and access restrictions are enabled.
- [ ] Cloudinary production folder and transformation limits are configured.
- [ ] Preview deployment passes the same build and test checks as production.

## Smoke test

1. Open the frontend and confirm the home page, keyboard skip link, navigation, and light/dark theme.
2. Register a new account, sign out, sign back in, and refresh the profile page.
3. Create a public journal with valid metadata and images; edit it and verify the detail page.
4. Create a private journal; verify it does not appear in discovery or a public profile.
5. Search and filter public journals; verify pagination and sorting.
6. Like/unlike a journal, add/edit/delete a comment, and refresh to verify counts.
7. Call `/api/v1/health` and `/api/v1/health/ready`; the latter must return `200` in production.
8. Confirm invalid credentials, unauthorized mutations, oversized files, and rate limits return safe error envelopes.

## Rollback

- Keep the previous Vercel and API deployment available until the smoke test passes.
- Roll back the frontend and API to the previous known-good versions if a critical path fails.
- Do not roll back database migrations destructively; deploy a compatible code fix or restore from a verified backup.
- Record the failed check and the release identifier before retrying.

## Performance and accessibility evidence

- [ ] Record p50/p95 timings for feed, detail, search, and journal mutations.
- [ ] Verify image lazy loading and responsive sizes on mobile and desktop.
- [ ] Complete keyboard-only sign-in, journal creation, discovery, like, and comment flows.
- [ ] Check semantic headings, form labels, focus states, alt text, and contrast in both themes.
