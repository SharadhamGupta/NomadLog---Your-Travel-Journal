# Technology Stack

## Runtime

| Area | Technology | Role |
| --- | --- | --- |
| Client | React + Vite | Responsive single-page application. |
| Routing | React Router | Client-side pages and protected navigation. |
| API | Node.js + Express | REST API, validation, authorization, and media orchestration. |
| Data | MongoDB + Mongoose | Users, journals, images, likes, comments, and bookmarks. |
| Media | Cloudinary + Multer | Validated avatar and journal-image uploads. |

## Security and reliability

| Technology | Role |
| --- | --- |
| bcryptjs | Password hashing. |
| jsonwebtoken + cookie | HTTP-only JWT session cookies. |
| Helmet | Secure HTTP headers. |
| CORS | Restricts browser API access to the configured client origin. |
| express-rate-limit | Limits auth and API request bursts. |
| Request IDs | Correlates API responses with structured logs. |

## Quality and delivery

| Technology | Role |
| --- | --- |
| ESLint | Static analysis for the React client. |
| Node test runner | API and integration-test baseline. |
| Playwright | Browser smoke tests. |
| Vercel | Recommended frontend hosting. |
| Render/Railway | Recommended API hosting. |
| MongoDB Atlas | Managed production database. |

See [Architecture](architecture.md), [Testing](testing.md), and [Deployment](deployment.md) for implementation details.

