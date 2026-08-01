# NomadLog — Your Travel Journal

NomadLog is a full-stack, responsive travel journal web application that enables travelers to preserve their journeys as structured stories, photo galleries, destinations, and personal memories. Users can publish public or private journals, explore other public stories, bookmark journals for reading list inspiration, and interact through likes and comments.

Built as a premium developer portfolio project, it showcases robust end-to-end product engineering, from database design and secure session management to responsive UI/UX, testing suites, and production-ready configurations.

---

## ✨ Features

### 🔐 Identity & Access Management
*   **Secure Authentication**: User signup, login, and logout backed by JSON Web Tokens (JWT) stored in HTTP-only, secure, same-site cookies to guard against XSS and CSRF attacks.
*   **Protected Profiles**: Customize traveler credentials, write bios, and upload custom profile photos (avatars) stored externally.
*   **Permissions Boundary**: Strict backend authorization rules ensuring users can only edit or delete their own journals, photos, comments, and profile details.

### 📖 Rich Journal & Photo Management
*   **Journal Lifecycle (CRUD)**: Create, view, update, and delete travel logs with specific destinations (Country, City, Date), descriptions, tags, and private/public visibility settings.
*   **Interactive Galleries**: Attach up to 20 images per journal (JPEG, PNG, WebP, max 5 MB each). Support for updating alt text, reordering photo positions, selecting cover images, and clean media cleanup on deletion.
*   **Draft Safety & Autosave**: Automatically cache unfinished journals locally on the user's browser, preventing data loss with recovery prompts and warnings before leaving unsaved forms.

### 🧭 Public Discovery & Social Hub
*   **Shareable Discovery Feed**: Advanced search and filter controls (by query keywords, country, or tags) with sorting (Newest, Oldest, Most Liked, Most Commented) and stable pagination.
*   **URL State Synchronization**: Synchronize discovery state directly to URL parameters for seamless sharing.
*   **Public Profiles**: View public journals contributed by any traveler.
*   **Social Engagements**: Double-click protected Likes, Comments (with edit/delete capabilities), and Bookmarks (saved reading list).

### 🎨 Design & Accessibility
*   **Dynamic Theme Engine**: Smooth toggle between Light and Dark visual modes with browser preference caching.
*   **Rich CSS System**: Vibrant, harmonized color palettes, responsive grids, sleek micro-animations, custom button loaders, and image loading skeletons.
*   **Accessibility First**: Features keyboard-navigable pages, a main content skip-link, semantic elements, and screen-reader-friendly form labels.

---

## 🛠️ Technology Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React (v18+), React Router DOM (v6) | Component-driven architecture and SPA routing. |
| **Styling** | Vanilla CSS (Modern Custom Properties) | Flexible grid/flexbox layouts and dark mode themes. |
| **Backend** | Node.js, Express.js | Structured REST API handling routing and middleware. |
| **Database** | MongoDB Atlas, Mongoose ODM | Document database for flexible travel schemas and index optimization. |
| **Media Service** | Cloudinary, Multer | Managed CDN storage for optimized image resizing and delivery. |
| **Security** | Helmet, CORS, Express Rate Limit, bcryptjs | Hardened HTTP headers, origin configuration, rate-limits, and password hashing. |
| **Quality/Testing** | ESLint, Node.js Test Runner, Playwright | Code linting, isolated API unit testing, and E2E browser tests. |
| **Deployment** | Vercel (client), Render / Railway (server) | Infrastructure-as-code configuration ready for automated deployments. |

---

## 📐 Architecture & Data Flows

```mermaid
flowchart TD
  subgraph Client [Browser Client App]
    SPA[React App & Router]
    LS[(Local Storage: Theme / Drafts)]
  end

  subgraph API_Server [API Server hosting Express]
    Middleware{Middleware: Auth / CORS / Helmet / Rate Limits}
    Router[Express Routers]
    JournalSvc[Journal Deletion & Media Orchestration]
  end

  subgraph External_Storage [Cloud Infrastructure]
    Mongo[(MongoDB Atlas)]
    Cloudinary[Cloudinary CDN]
  end

  SPA -->|HTTPS REST + Secure Cookies| Middleware
  Middleware --> Router
  Router --> Mongo
  Router --> JournalSvc
  JournalSvc --> Cloudinary
  Cloudinary -->|Optimized Media URLs| SPA
```

- **Client Layer**: Manages client-side routing, local draft preservation, state management, and asset presentation.
- **Server Layer**: Enforces rate limiting, token decryption, request validation schemas, and database transactions.
- **Persistence Layer**: Optimized database storage utilizing text indexing for robust text search, unique constraints for Likes/Bookmarks, and Cloudinary pipelines for external media cleanup.

---

## 📂 Directory Structure

```text
├── .github/workflows/   # CI verification pipeline configuration
├── client/
│   ├── e2e/             # Playwright browser end-to-end integration tests
│   ├── src/
│   │   ├── api/         # Axios client setup and endpoints contract mapping
│   │   ├── auth/        # Auth context provider, state, and authentication forms
│   │   ├── hooks/       # Custom React hooks (local draft state recovery)
│   │   ├── journals/    # Journal editor, detail logs, discovery, and bookmark components
│   │   └── App.jsx      # Main layout router and theme synchronization
│   ├── index.html       # Landing index shell and SEO description metadata
│   └── vite.config.js   # Vite development server and bundling config
├── server/
│   ├── src/
│   │   ├── config/      # Application variables load and schema validations
│   │   ├── middleware/  # JWT parser, authorization guards, request logs, error handlers
│   │   ├── models/      # Mongoose Schemas (User, Journal, Image, Like, Comment, Bookmark)
│   │   ├── routes/      # Express routes (Auth, Users, Journals, Socials)
│   │   ├── services/    # Image upload and cascade deletion managers
│   │   └── app.js       # App setup and middleware assembly
│   ├── test/            # Server health endpoints and deletion lifecycle tests
│   └── package.json     # Node script targets and server dependencies
├── docs/                # Technical specs (Architecture, contract specifications, setup)
├── render.yaml          # Render blueprint specification for automated service deploys
└── package.json         # Workspace execution scripts
```

---

## 🚀 Getting Started

### Prerequisites
*   [Node.js](https://nodejs.org/) v20.x or newer
*   A running [MongoDB](https://www.mongodb.com/) instance (local or Atlas cluster)
*   A free [Cloudinary](https://cloudinary.com/) account for avatar and photo uploads

### Installation
Clone the repository and install the dependencies for both client and server layers:

```bash
# Install client-side dependencies
npm install --prefix client

# Install server-side dependencies
npm install --prefix server
```

### Environment Configuration
Copy the template files to configure environment parameters locally:

```bash
cp client/.env.example client/.env
cp server/.env.example server/.env
```

Define the parameters inside `server/.env` and `client/.env`:

#### Server Environment Variables (`server/.env`)
*   `NODE_ENV`: Runtime environment (`development`, `production`, `test`)
*   `PORT`: Port for the API server (default: `4000`)
*   `CLIENT_ORIGIN`: Allowed origins for CORS (default: `http://localhost:5173`)
*   `MONGODB_URI`: Database connection URL
*   `MONGODB_TEST_URI`: MongoDB connection string dedicated for automated tests
*   `JWT_SECRET`: Random key to encrypt and sign JWT tokens (minimum 32 characters)
*   `JWT_EXPIRES_IN`: Lifespan of JWT session cookies (default: `2h`)
*   `COOKIE_NAME`: Session cookie key (default: `nomadlog_session`)
*   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Credentials acquired from your Cloudinary dashboard

#### Client Environment Variables (`client/.env`)
*   `VITE_API_BASE_URL`: Endpoint of the target server API (default: `http://localhost:4000/api/v1`)

---

## 💻 Running Locally

To run the application locally, open separate terminal windows and run:

```bash
# Start server in watch mode
npm run dev:server

# Start client development server
npm run dev:client
```

*   **Frontend**: Navigate to `http://localhost:5173`
*   **Backend Health Check**: Check status at `http://localhost:4000/api/v1/health`
*   **Database Seeding**: Populate search and discovery with mock data:
    ```bash
    npm run --prefix server seed
    ```

---

## 🧪 Testing & Verification

NomadLog runs code quality audits and end-to-end tests:

```bash
# Run linting, client building, and server unit tests
npm run check

# Execute full check suite AND Playwright browser integration tests
npm run verify
```

To run Playwright browser tests for the first time, you must download the Chromium browser bin:
```bash
npx --prefix client playwright install chromium
```

---

## 📡 Core API Specification

The REST API endpoints are prefix-routed under `/api/v1`:

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| **POST** | `/auth/register` | Register a new user profile | No |
| **POST** | `/auth/login` | Login user and issue cookie token | No |
| **POST** | `/auth/logout` | Clear user session cookie | Yes |
| **GET** | `/auth/me` | Fetch active user credentials and stats | Yes |
| **GET** | `/users/:username` | Retrieve public traveler stats and logs | No |
| **PATCH** | `/users/me` | Edit user biography and name | Yes |
| **POST** | `/users/me/avatar` | Upload profile image avatar | Yes |
| **GET** | `/journals` | Query and discover public travel journals | No |
| **POST** | `/journals` | Publish a new travel journal | Yes |
| **GET** | `/journals/:id` | View detailed journal and comment lists | No |
| **PATCH** | `/journals/:id` | Update metadata of owned journal | Yes |
| **DELETE** | `/journals/:id` | Remove journal and cascade clean relations | Yes |
| **POST** | `/journals/:id/images` | Upload new photo array to gallery | Yes |
| **DELETE** | `/journals/:id/images/:imgId`| Remove a specific photo | Yes |
| **POST** | `/journals/:id/likes` | Like a public travel journal | Yes |
| **POST** | `/journals/:id/bookmark` | Add journal to saved reading list | Yes |
| **GET** | `/users/me/bookmarks` | Retrieve saved bookmark journals | Yes |

For full request/response schemas, error envelope models, and validation details, consult the [API & Data Contract Spec](docs/api-data-contract.md).

---

## 📈 Future Roadmaps
*   **Email Workflows**: Implement password reset flows and verification links.
*   **Social Networking**: Creator follow profiles and feed recommendations.
*   **Notifications Engine**: Real-time push updates for comments and likes.
*   **Offline Mode**: Enable client-side caching to read journals when disconnected.
*   **Rich Text Composer**: Support block-level formatting for journal editing.

---

## 📄 License
This repository is licensed under the [MIT License](LICENSE).
