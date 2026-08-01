# NomadLog API and Data Contract

**Status:** Proposed for MVP  
**Companion:** `docs/architecture.md`  
**API base path:** `/api/v1`  
**Format:** JSON unless an endpoint explicitly accepts `multipart/form-data`

## 1. Contract conventions

- Dates are ISO 8601 UTC strings, for example `2026-07-31T10:15:00.000Z`. A `travelDate` is a date-only string: `YYYY-MM-DD`.
- IDs are MongoDB ObjectId strings.
- All endpoints return `application/json`; image uploads use `multipart/form-data`.
- Authenticated browser requests use the HTTP-only session cookie. Axios must use `withCredentials: true`.
- The server ignores unknown write fields and derives ownership, timestamps, and counters itself.
- Successful writes return the current resource representation. Deletion returns `204 No Content`.

### Envelope shapes

Single resource:

```json
{ "data": { "...resource fields": "..." } }
```

Collection:

```json
{
  "data": [{ "...resource fields": "..." }],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "hasNextPage": true
  }
}
```

Error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "fields": { "title": "Title is required." }
  }
}
```

`fields` is included only for input validation errors. Error messages are safe for user display; internal details belong in server logs only.

## 2. Shared representations

### Public author summary

```json
{
  "id": "66a1c5cde38b7df5f3651111",
  "username": "sarahtravels",
  "name": "Sarah Khan",
  "avatar": {
    "url": "https://res.cloudinary.com/.../avatar.webp",
    "altText": "Portrait of Sarah Khan"
  }
}
```

`avatar` can be `null`.

### Image

```json
{
  "id": "66a1c5cde38b7df5f3652222",
  "url": "https://res.cloudinary.com/.../nomadlog/journals/abc/sunrise.webp",
  "altText": "Sunrise over the Himalayan valley",
  "width": 1600,
  "height": 1067,
  "format": "webp",
  "bytes": 248900,
  "position": 0
}
```

The API never returns Cloudinary credentials or a media `publicId` to the client.

### Journal summary

Returned by feeds, search, and profile journal lists.

```json
{
  "id": "66a1c5cde38b7df5f3653333",
  "title": "Ten days in Ladakh",
  "description": "A slow road trip through high-altitude valleys.",
  "destination": "Leh–Ladakh",
  "country": "India",
  "city": "Leh",
  "travelDate": "2026-06-15",
  "tags": ["road-trip", "mountains"],
  "coverImage": null,
  "visibility": "public",
  "likeCount": 14,
  "commentCount": 3,
  "author": { "...": "Public author summary" },
  "createdAt": "2026-07-01T10:30:00.000Z",
  "updatedAt": "2026-07-02T09:10:00.000Z",
  "viewerHasLiked": false
}
```

`viewerHasLiked` is `false` for anonymous viewers. Private journal summaries are returned only in an authenticated author-owned context.

### Journal detail

Journal detail contains every summary field plus `story` and `images`:

```json
{
  "id": "66a1c5cde38b7df5f3653333",
  "title": "Ten days in Ladakh",
  "description": "A slow road trip through high-altitude valleys.",
  "story": "The first morning began before sunrise...",
  "destination": "Leh–Ladakh",
  "country": "India",
  "city": "Leh",
  "travelDate": "2026-06-15",
  "tags": ["road-trip", "mountains"],
  "coverImage": { "...": "Image or null" },
  "images": [{ "...": "Image" }],
  "visibility": "public",
  "likeCount": 14,
  "commentCount": 3,
  "author": { "...": "Public author summary" },
  "createdAt": "2026-07-01T10:30:00.000Z",
  "updatedAt": "2026-07-02T09:10:00.000Z",
  "viewerHasLiked": false
}
```

### Comment

```json
{
  "id": "66a1c5cde38b7df5f3654444",
  "text": "The colours are incredible.",
  "author": { "...": "Public author summary" },
  "createdAt": "2026-07-03T12:00:00.000Z",
  "updatedAt": "2026-07-03T12:00:00.000Z"
}
```

## 3. Data validation and persistence rules

| Field | Rules |
| --- | --- |
| `username` | Required; 3–30 characters; lowercase letters, numbers, and underscores; normalized to lowercase; unique. |
| `email` | Required; valid email; normalized to lowercase; unique. |
| `password` | Required on registration; 8–72 characters; never returned or logged. |
| `name` | Required; 1–80 characters. |
| `bio` | Optional; maximum 500 characters. |
| `title` | Required; 1–120 characters. |
| `description` | Optional; maximum 300 characters. |
| `story` | Required; 1–20,000 characters, stored as plain text. |
| `destination`, `country`, `city` | Trimmed strings; `country` is required and at most 80 characters; others are at most 120 characters. |
| `travelDate` | Required valid `YYYY-MM-DD`; cannot be in the future for MVP. |
| `visibility` | Required on create; exactly `public` or `private`; defaults to `public` if omitted. |
| `tags` | Optional array of 0–10 unique strings; each 1–30 characters; normalize to lowercase kebab-case. |
| `comment.text` | Required; 1–1,000 plain-text characters. |
| Image files | JPEG, PNG, or WebP; maximum 5 MB each; 20 gallery images maximum per journal. |

The server trims whitespace, rejects strings that become empty after trimming, and preserves paragraph line breaks in `story` and comments. It does not accept arbitrary HTML.

### Collection fields and indexes

| Collection | Required server-managed fields | Important indexes |
| --- | --- | --- |
| `users` | `_id`, `passwordHash`, `createdAt`, `updatedAt` | unique `email`; unique `username` |
| `journals` | `_id`, `authorId`, `imageCount`, `likeCount`, `commentCount`, timestamps | `{ visibility, createdAt }`; `{ authorId, createdAt }`; text index across searchable journal fields |
| `images` | `_id`, `journalId`, storage `publicId`, timestamps | `{ journalId, position }` |
| `likes` | `_id`, `userId`, `journalId`, `createdAt` | unique `{ userId, journalId }`; `{ journalId, createdAt }` |
| `comments` | `_id`, `journalId`, `userId`, timestamps | `{ journalId, createdAt }`; `{ userId, createdAt }` |

## 4. Authentication endpoints

### `POST /auth/register`

Creates a user and starts a session.

Request:

```json
{
  "username": "sarahtravels",
  "email": "sarah@example.com",
  "password": "correct-horse-battery-staple",
  "name": "Sarah Khan",
  "country": "India"
}
```

Response: `201 Created`, `Set-Cookie: nomadlog_session=...; HttpOnly; Secure; SameSite=Lax`

```json
{
  "data": {
    "id": "66a1c5cde38b7df5f3651111",
    "username": "sarahtravels",
    "email": "sarah@example.com",
    "name": "Sarah Khan",
    "bio": "",
    "country": "India",
    "avatar": null,
    "createdAt": "2026-07-31T10:00:00.000Z"
  }
}
```

Errors: `400` validation error; `409` when email or username already exists; `429` rate limit.

### `POST /auth/login`

Request:

```json
{ "email": "sarah@example.com", "password": "correct-horse-battery-staple" }
```

Response: `200 OK` with the same account representation and session cookie as registration. Invalid credentials return `401 INVALID_CREDENTIALS` with a non-specific message.

### `POST /auth/logout`

Clears the session cookie. Response: `204 No Content`. This endpoint is idempotent.

### `GET /auth/me`

Returns the current account. Response: `200 OK` with the account representation above. If there is no valid session, return `401 UNAUTHENTICATED`.

## 5. Profile endpoints

### `GET /users/me`

Requires authentication. Returns the current account plus `journalCount`.

### `PATCH /users/me`

Requires authentication. Updates the supplied editable fields only.

Request:

```json
{
  "name": "Sarah Khan",
  "bio": "Engineering by day, mountains whenever possible.",
  "country": "India"
}
```

Response: `200 OK` with the updated account. Username and email changes are excluded from MVP; avatar upload is a separate `multipart/form-data` endpoint: `POST /users/me/avatar` with one `image` field.

### `GET /users/:username`

Returns a public profile plus the user's public journals, paginated with `page` and `limit` query parameters. Private journals are excluded regardless of caller identity except that the owner can retrieve them through `GET /journals?mine=true`.

## 6. Journal endpoints

### `GET /journals`

Public feed and search endpoint. Returns public journals by default.

| Query parameter | Type | Default / permitted values |
| --- | --- | --- |
| `page` | integer | `1`, minimum `1` |
| `limit` | integer | `10`, range `1`–`50` |
| `q` | string | Partial text query; maximum 100 characters |
| `country` | string | Exact normalized country filter |
| `tag` | string | Normalized tag filter |
| `fromDate`, `toDate` | date | Inclusive travel-date range |
| `sort` | enum | `newest` (default), `oldest`, `mostLiked`, `mostCommented` |
| `mine` | boolean | `false` by default; when `true`, requires authentication and returns only caller-owned journals of either visibility |

Response: `200 OK` with a collection of journal summaries.

`q` searches title, story, destination, country, city, and tags. Search results are public only unless `mine=true`. Do not expose a separate unscoped `/search` endpoint.

### `POST /journals`

Requires authentication. Creates a journal with metadata only; images are uploaded in a follow-up request so validation and cleanup are easier to handle.

Request:

```json
{
  "title": "Ten days in Ladakh",
  "description": "A slow road trip through high-altitude valleys.",
  "story": "The first morning began before sunrise...",
  "destination": "Leh–Ladakh",
  "country": "India",
  "city": "Leh",
  "travelDate": "2026-06-15",
  "visibility": "public",
  "tags": ["road trip", "mountains"]
}
```

Response: `201 Created` with a journal detail whose `images` is initially empty. The API assigns `authorId`, counters, and timestamps.

### `GET /journals/:journalId`

Returns a journal detail. Response: `200 OK` if public, or when the caller is the private journal's author. Return `404 JOURNAL_NOT_FOUND` for a private journal requested by anyone else so its existence is not disclosed.

### `PATCH /journals/:journalId`

Requires the author. Request accepts any editable journal fields from the creation contract. Response: `200 OK` with the updated journal detail.

Changing a journal from public to private immediately hides it from feed/search/profile results and prevents new likes/comments. Existing like and comment records are retained for a potential later return to public visibility.

### `DELETE /journals/:journalId`

Requires the author. Response: `204 No Content`.

The deletion service must delete journal images from Cloudinary and remove journal, image, like, and comment records. It must be safe to retry if a partial storage cleanup fails.

## 7. Image endpoints

### `POST /journals/:journalId/images`

Requires the journal author. Accepts `multipart/form-data`.

| Form field | Requirement |
| --- | --- |
| `images` | One to 20 image files, subject to the total journal gallery limit of 20. |
| `altTexts` | JSON array of strings matching submitted image order; empty strings are allowed temporarily but should be prompted for in UI. |

Response: `201 Created` with:

```json
{
  "data": {
    "images": [{ "...": "Image" }],
    "coverImage": { "...": "Image or null" },
    "imageCount": 3
  }
}
```

The first uploaded gallery image becomes `coverImage` only if the journal does not already have a cover. The API rejects all files in a batch if accepting it would exceed 20 images.

### `PATCH /journals/:journalId/images/:imageId`

Requires the journal author. Updates `altText` or `position`.

```json
{ "altText": "Prayer flags above the mountain pass", "position": 1 }
```

Response: `200 OK` with the updated image. Reordering must result in unique, contiguous positions within the journal.

### `DELETE /journals/:journalId/images/:imageId`

Requires the journal author. Response: `204 No Content` after deleting Cloudinary media and its metadata. If the deleted image was the cover, the lowest-position remaining image becomes the cover; if none remains, `coverImage` becomes `null`.

## 8. Likes endpoints

### `POST /journals/:journalId/likes`

Requires authentication and a public journal. Creates a like.

Response: `201 Created`:

```json
{ "data": { "journalId": "66a1c5cde38b7df5f3653333", "viewerHasLiked": true, "likeCount": 15 } }
```

If the caller has already liked the journal, return `409 ALREADY_LIKED`. A unique database index is mandatory; do not rely on a prior read check.

### `DELETE /journals/:journalId/likes`

Requires authentication. Removes the caller's like. Response: `200 OK` with `viewerHasLiked: false` and the current count. If no like exists, return the same successful state so unlike is idempotent.

## 9. Comments endpoints

### `GET /journals/:journalId/comments`

Returns comments for a public journal, or a private journal owned by the caller. Supports `page` and `limit` with the same bounds as journal lists. Comments are sorted oldest-first so a conversation reads naturally.

Response: `200 OK` with the collection envelope and comment representations.

### `POST /journals/:journalId/comments`

Requires authentication and a public journal.

Request:

```json
{ "text": "The colours are incredible." }
```

Response: `201 Created` with a Comment. The API increments `journal.commentCount` atomically with creation.

### `PATCH /comments/:commentId`

Requires the comment author.

```json
{ "text": "The colours are incredible—especially at sunrise." }
```

Response: `200 OK` with the updated Comment. The API preserves `createdAt` and updates `updatedAt`.

### `DELETE /comments/:commentId`

Requires the comment author. Response: `204 No Content`. The API decrements the journal's count without allowing it to go below zero.

## 10. Saved journal endpoints

### `POST /journals/:journalId/bookmark`

Requires authentication and a public journal. Saves the journal for the current user. Response: `201 Created` with `{ "data": { "journalId": "...", "viewerHasSaved": true } }`. A duplicate save returns `409 ALREADY_SAVED`.

### `DELETE /journals/:journalId/bookmark`

Requires authentication. Removes the current user's saved journal and is idempotent. Response: `200 OK` with `viewerHasSaved: false`.

### `GET /users/me/bookmarks`

Requires authentication. Returns the user's saved public journals using the standard collection and pagination envelope, newest saved first. Private or deleted journals are omitted.

## 11. Status and error-code reference

| HTTP status | Code | Meaning |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Body, query, or file input is invalid. |
| `401` | `UNAUTHENTICATED` / `INVALID_CREDENTIALS` | No valid session or invalid login credentials. |
| `403` | `FORBIDDEN` | Valid session but caller does not own the resource/action. |
| `404` | `JOURNAL_NOT_FOUND`, `COMMENT_NOT_FOUND`, `USER_NOT_FOUND` | Resource is absent or intentionally not visible. |
| `409` | `EMAIL_IN_USE`, `USERNAME_IN_USE`, `ALREADY_LIKED` | Request conflicts with existing state. |
| `413` | `PAYLOAD_TOO_LARGE` | Request or image exceeds configured size. |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Uploaded file is not JPEG, PNG, or WebP. |
| `429` | `RATE_LIMITED` | Client exceeded a route's configured rate limit. |
| `500` | `INTERNAL_ERROR` | Unexpected error; no diagnostic details returned to the client. |

## 11. Contract tests required before UI integration

- Register, login, `/auth/me`, expired session, and logout cookie behavior.
- Reject public access to private journals, private images, and private comments.
- Reject all journal/image/comment mutations by a non-owner.
- Enforce duplicate email, username, and like behavior, including concurrent like requests.
- Validate pagination bounds, invalid sort values, date ranges, and search filtering.
- Reject oversized and invalid-signature image files; accept only permitted formats and no more than 20 gallery images.
- Verify journal deletion removes related MongoDB records and triggers Cloudinary asset cleanup.
- Verify error envelope and HTTP status codes on every failed endpoint.
