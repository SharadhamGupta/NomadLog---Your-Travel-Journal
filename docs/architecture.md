# NomadLog Architecture

**Status:** Proposed for MVP  
**Source:** NomadLog PRD v1.0  
**Last updated:** 2026-07-31

## 1. Purpose and scope

NomadLog is a responsive travel-journal application. Users create travel stories with photos, choose public or private visibility, discover public journals, and interact through likes and comments.

This architecture intentionally supports the PRD's version-one scope only. It excludes bookings, payments, chat, videos, offline mode, group trips, follow relationships, and live real-time updates.

## 2. Architecture at a glance

```mermaid
flowchart LR
  B["Web browser"] -->|"HTTPS"| F["React single-page app\nVercel"]
  F -->|"JSON REST API\ncredentialed cookie"| A["Express API\nRender or Railway"]
  A -->|"Mongoose"| M[("MongoDB Atlas")]
  A -->|"signed upload or server upload"| C["Cloudinary\nmedia storage"]
  C -->|"optimized image URL"| B
```

The React app is responsible for presentation, client-side navigation, accessible forms, and optimistic UI where safe. The Express API is the sole authority for authentication, authorization, validation, querying, and data mutations. MongoDB stores application data and Cloudinary stores image binaries.

## 3. Technology decisions

| Area | Decision | Why |
| --- | --- | --- |
| Client | React, React Router, Axios, Tailwind CSS | Matches the PRD and supports a fast responsive SPA. |
| API | Node.js, Express | Simple REST service with mature middleware ecosystem. |
| Database | MongoDB Atlas with Mongoose | Fits journal documents and the proposed stack. |
| Authentication | Short-lived JWT in an HTTP-only, Secure cookie | Avoids exposing a token to JavaScript and supports protected API routes. |
| Images | Cloudinary for MVP | Persistent, optimized media storage; local disks on Vercel/Render are ephemeral. |
| Deployment | Vercel (client), Render or Railway (API), MongoDB Atlas | Managed deployment with independently deployable client and API. |

Use current stable package versions when implementation begins. The initial implementation should use JavaScript consistently (or TypeScript consistently if selected before Phase 0); do not mix the two.

## 4. Service boundaries

### React client

- Renders public discovery pages and authenticated journal/profile pages.
- Uses route guards only for user experience; it must never be treated as an authorization boundary.
- Sends API requests with credentials enabled so the browser includes the authentication cookie.
- Stores theme preference (`light` or `dark`) in `localStorage`; it stores no authentication token there.
- Renders images from Cloudinary URLs and supplies editable alt text for every uploaded image.

### Express API

- Exposes versioned routes under `/api/v1` and returns JSON for success and failure cases.
- Validates and sanitizes every request before database access.
- Applies Helmet, restrictive CORS, rate limits, request-size limits, and centralized error handling.
- Enforces authentication and resource ownership independently of the client.
- Coordinates image upload/delete operations with Cloudinary and persists only image metadata/URLs in MongoDB.

### MongoDB Atlas

- Stores users, journals, image metadata, likes, comments, and derived counters.
- Enforces relationships at application level and uniqueness with indexes.
- Uses database migrations/seeding scripts for repeatable environment setup.

### Cloudinary

- Stores cover and gallery images in per-journal folders.
- Performs image transformation/delivery; the API limits accepted format, number, and size before upload.
- Image assets are deleted when their parent journal is deleted. If a delete fails, record the failure for retry rather than silently orphaning data.

## 5. Authentication, authorization, and privacy

### Session model

1. A user registers or logs in with email and password.
2. The API hashes passwords with bcrypt and signs a short-lived JWT containing only the user ID and session-relevant claims.
3. The API sets the JWT in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. In local development, `Secure` is disabled only when serving over HTTP.
4. Authentication middleware verifies the cookie and attaches the authenticated user identity to the request.
5. Logout clears the cookie. An expired or invalid cookie produces `401 Unauthorized`.

The MVP does not need refresh tokens. When a session expires, the client should show a clear sign-in state and preserve unsaved form content where practical.

### Authorization rules

| Resource/action | Allowed users |
| --- | --- |
| View a public journal | Anyone |
| View a private journal | Its author only |
| Create a journal | Authenticated user |
| Edit/delete a journal or its images | Its author only |
| View/edit own profile | Authenticated profile owner |
| Like/unlike a public journal | Authenticated user, excluding duplicate likes |
| Create a comment on a public journal | Authenticated user |
| Edit/delete a comment | Its author only |

Private journals are never returned by public feed, search, destination pages, or another user's profile. Counts may be visible only where the journal itself is visible.

## 6. Data model

All collections use MongoDB-generated `_id` values, timestamps, and server-controlled ownership fields. Client input must never set `authorId`, `userId`, counters, or timestamps.

### User

```text
User {
  _id, username, email, passwordHash, name, bio, country,
  avatar: { url, publicId, altText },
  createdAt, updatedAt
}
```

- `email` and normalized `username` are unique.
- Never return `passwordHash` in API responses.

### Journal

```text
Journal {
  _id, authorId, title, description, story,
  destination, country, city, travelDate,
  visibility: "public" | "private",
  tags: [string],
  coverImage: Image | null,
  imageCount, likeCount, commentCount,
  createdAt, updatedAt
}
```

- `title`, `story`, `country`, and `travelDate` are required. `destination` is a user-friendly place label and may match city/country.
- `tags` are normalized, de-duplicated, and capped to prevent unbounded documents.
- The count fields are denormalized for fast feed rendering and are updated atomically with their source operations.

### Image

```text
Image {
  _id, journalId, url, publicId, altText, width, height,
  format, bytes, position, createdAt
}
```

- A journal owns at most 20 gallery images; its separate cover image may reference a gallery image or be stored independently. For the MVP, use the first gallery image as the cover whenever possible to avoid duplicates.
- Allow only JPEG, PNG, and WebP, and reject originals over 5 MB.

### Like

```text
Like { _id, userId, journalId, createdAt }
```

- A compound unique index on `{ userId, journalId }` prevents duplicate likes even under concurrent requests.

### Comment

```text
Comment { _id, journalId, userId, text, createdAt, updatedAt }
```

Comments are paginated and include a minimal public author summary when read.

### Required indexes

- `User`: unique `email`, unique normalized `username`.
- `Journal`: `{ visibility, createdAt }`, `{ authorId, createdAt }`, `{ visibility, country, travelDate }`, and a text index on `title`, `story`, `destination`, `country`, `city`, and `tags`.
- `Image`: `{ journalId, position }`.
- `Like`: unique `{ userId, journalId }`, plus `{ journalId, createdAt }`.
- `Comment`: `{ journalId, createdAt }`, `{ userId, createdAt }`.

## 7. API conventions

All API endpoints are prefixed with `/api/v1`. Resource endpoints use nouns and nested paths where the parent provides important context.

| Area | Routes |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Current profile | `GET /users/me`, `PATCH /users/me` |
| Public profile | `GET /users/:username` |
| Journals | `GET /journals`, `POST /journals`, `GET /journals/:journalId`, `PATCH /journals/:journalId`, `DELETE /journals/:journalId` |
| Images | `POST /journals/:journalId/images`, `DELETE /journals/:journalId/images/:imageId` |
| Likes | `POST /journals/:journalId/likes`, `DELETE /journals/:journalId/likes` |
| Comments | `GET /journals/:journalId/comments`, `POST /journals/:journalId/comments`, `PATCH /comments/:commentId`, `DELETE /comments/:commentId` |

`GET /journals` is the feed and search endpoint. It accepts `page`, `limit` (maximum 50), `q`, `country`, `fromDate`, `toDate`, `tag`, and `sort` (`newest`, `oldest`, `mostLiked`, `mostCommented`). It returns a stable pagination object with `items`, `page`, `limit`, `total`, and `hasNextPage`.

Error responses use one shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A human-readable explanation",
    "fields": { "title": "Title is required" }
  }
}
```

Use `400` for malformed input, `401` for no valid session, `403` for a valid user lacking access, `404` when a resource is not visible/existent, `409` for conflicts such as duplicate email or duplicate like, and `429` for rate limits.

## 8. Key request flows

### Create a journal

1. The authenticated user fills in journal details and selects images.
2. The client validates basic constraints for quick feedback, then submits to the API.
3. The API validates the payload and files again, uploads accepted files to Cloudinary, and creates the journal/image records.
4. The API returns the journal summary. The client routes to its detail page.
5. If database creation fails after media upload, the API schedules deletion of newly uploaded assets and returns an error.

### Discover and search

1. A visitor requests `GET /journals` with optional filters.
2. The API applies `visibility: public`, the requested filters, indexed search, sort, and bounded pagination.
3. The API returns journal cards with author summaries and image delivery URLs.

### Like and comment

1. The client sends the action to the journal-specific endpoint.
2. The API verifies the session and public visibility, applies the unique/ownership rule, and atomically updates counts.
3. The API returns current counts and, when relevant, the created/updated comment.

The MVP does not use WebSockets. “Instant” updates refer to updating the active client view immediately after a successful API response; data remains correct after refresh.

## 9. Security and operational requirements

- Hash passwords with bcrypt using a configured cost appropriate for the deployed runtime.
- Validate request bodies with a schema-validation library; sanitize rich-text/plain story content and render user content as escaped text in the client.
- Apply stricter rate limits to registration, login, uploads, comments, and likes than to public reads.
- Configure CORS to the exact frontend origin and enable credentials; never use wildcard origins with cookies.
- Set cookie flags per environment and use HTTPS in production.
- Limit JSON body and multipart upload sizes. Verify MIME type and file signature where supported; do not trust a filename extension.
- Keep secrets only in server environment variables: database URI, JWT secret, Cloudinary credentials, and frontend/API origins.
- Log structured operational events without passwords, JWTs, email addresses, or other sensitive request data.
- Back up MongoDB through Atlas and configure production health checks for the API.

## 10. Non-functional design

### Performance

- Serve transformed Cloudinary images with responsive widths and lazy loading.
- Query only the fields needed for feed cards; fetch full story/gallery data only on the detail page.
- Use server pagination with default limit 10, matching the PRD.
- Add indexes before load testing search and sorting.
- Define the `<500 ms` API target as application/API time excluding image download time; measure p50 and p95 after deployment.

### Accessibility and responsive behavior

- Use semantic landmarks, labelled form controls, visible focus states, keyboard-operable menus/dialogs, and sufficient contrast in both themes.
- Require alt text for cover images and prompt for alt text on gallery images; a reasonable location-based default may be offered but the user can edit it.
- Build mobile-first layouts and test phone, tablet, and desktop breakpoints.

### Reliability

- Centralize API error translation so errors do not expose stack traces in production.
- Provide skeleton, empty, retry, and offline-error states in the client.
- Journal deletion must remove its comments, likes, image records, and media assets. Implement it as a carefully tested service operation rather than scattered controller deletes.

## 11. Deployment and environments

| Environment | Client | API | Data/media |
| --- | --- | --- | --- |
| Local development | Vite dev server | Express dev server | Local/test Atlas database and Cloudinary dev folder |
| Preview | Vercel preview | Preview API deployment | Isolated test database/media folder |
| Production | Vercel | Render or Railway | Production Atlas cluster and Cloudinary production folder |

The client receives only public configuration (such as `VITE_API_BASE_URL`). Secrets are configured in the API host and never committed. Configure Vercel rewrites or an explicit API base URL so development and production both use the same request contract.

## 12. Explicit MVP trade-offs and future evolution

- No follow graph, notifications, chat, or WebSockets in v1.
- No full-text search engine initially; MongoDB text search is sufficient until relevance, typo tolerance, or scale requires Algolia/Meilisearch.
- No background job system initially. If cleanup retries or media processing becomes substantial, add a queue and worker.
- No refresh token rotation initially; add it only if the product requires persistent long-lived sessions across devices.
- No offline-first behavior; client mutation errors are shown clearly and can be retried.

## 13. Decisions required before implementation

These decisions have safe defaults below, so they should not block the MVP:

| Decision | Default |
| --- | --- |
| Language | JavaScript end-to-end for the fastest start; select TypeScript instead only if type safety is a priority before scaffolding. |
| Styling | Tailwind CSS, to keep responsive and dark-mode states consistent. |
| Media provider | Cloudinary. |
| Journal visibility | Private journals are author-only. |
| Cover image | First gallery image can serve as cover to avoid duplicate storage. |
| Session lifetime | Short-lived secure cookie; login again after expiry. |
| Content formatting | Plain text with paragraph breaks for MVP; no arbitrary HTML or rich-text editor. |

## 14. Implementation readiness checklist

- [ ] Choose JavaScript or TypeScript and scaffold client/API consistently.
- [ ] Create Atlas and Cloudinary environments and record secret names (never secret values).
- [ ] Define Mongoose schemas, indexes, and validation schemas from Section 6.
- [ ] Implement the API contract from Section 7 with integration tests.
- [ ] Implement authorization cases from Section 5 before exposing mutation UI.
- [ ] Build the client in vertical slices: authentication, journal creation/detail, discovery, then social features.
- [ ] Test responsive, keyboard, validation, visibility, and ownership flows before production release.
