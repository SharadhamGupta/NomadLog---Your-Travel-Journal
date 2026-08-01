# NomadLog Testing

## Fast verification

From the repository root:

```powershell
npm.cmd run check
```

This runs the client lint, client production build, and server API tests.

## Browser tests

Install dependencies, then install the Chromium browser once:

```powershell
npm.cmd install --prefix client
npm.cmd --prefix client exec playwright install chromium
```

Run the browser smoke suite:

```powershell
npm.cmd --prefix client run test:e2e
```

Or run all checks, including browser tests:

```powershell
npm.cmd run verify
```

The browser suite starts the client and API automatically. A MongoDB connection is only required for tests that submit real account/journal mutations; the smoke suite covers the public shell, discovery controls, URL state, and accessible registration fields.

## Database integration test

Set `MONGODB_TEST_URI` in `server/.env` to an isolated test database and run:

```powershell
npm.cmd test --prefix server
```

Never point integration tests at production data.
