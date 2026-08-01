# Development Seed Content

Seed data is for local/preview evaluation only. It creates three fictional travelers and public journals with realistic titles, locations, tags, and stories.

## Usage

Set these values in `server/.env`:

```env
SEED_DATABASE=true
MONGODB_URI=your-development-database
```

Then run:

```powershell
npm.cmd run seed --prefix server
```

The script refuses to run in production or without the explicit `SEED_DATABASE=true` flag. Never use the demo password in a production environment.

## Editorial standard

- Titles identify a specific moment or place, rather than saying only “My trip.”
- Descriptions explain why the story may be useful or interesting to another traveler.
- Country, city, and destination are specific enough to filter meaningfully.
- Tags describe the experience (`photography`, `slow-travel`, `culture`) and remain lowercase.
- Real production stories must include meaningful image alt text and must not use fictional seed identities.
