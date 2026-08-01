# NomadLog Deployment

## Recommended host layout

| Component | Host | Root/build |
| --- | --- | --- |
| React client | Vercel | Root `client`, build `npm run build`, output `dist` |
| Express API | Render or Railway | Root `server`, build `npm ci`, start `npm start` |
| Database | MongoDB Atlas | Production cluster, restricted network access |
| Images | Cloudinary | Production cloud/folder |

## API environment

Configure these only on the API host:

```env
NODE_ENV=production
PORT=4000
CLIENT_ORIGIN=https://your-frontend-domain.example
MONGODB_URI=your-production-atlas-uri
JWT_SECRET=long-random-production-secret
JWT_EXPIRES_IN=2h
COOKIE_NAME=nomadlog_session
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

The API refuses to start in production when required database, JWT, or Cloudinary variables are missing. The frontend only needs:

```env
VITE_API_BASE_URL=https://your-api-domain.example/api/v1
```

## Deployment sequence

1. Create the Atlas production cluster and allow only the API host's network access.
2. Create the Cloudinary production environment.
3. Deploy the API and wait for `/api/v1/health/ready` to return `200`.
4. Deploy the Vercel client with the production API base URL.
5. Update `CLIENT_ORIGIN` with the final Vercel/custom domain and redeploy the API.
6. Run the smoke test in `docs/launch-checklist.md`.

## Observability

Every API response includes `X-Request-Id`. API request logs are JSON with request ID, method, path, status, and duration; they never include cookies, JWTs, passwords, or request bodies. Use the request ID to correlate a user-reported error with host logs.

## Rollback

Keep the previous Vercel and API deployments available. Roll back code deployments first; do not destructively roll back database state. Re-run `/health/ready` and the smoke test after rollback.

