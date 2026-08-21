# Production Deployment

The production server serves the Vite build and the `/api` endpoints from the same domain. This keeps direct loads and refreshes of `/store/<businessId>` working.

## Build and start

```bash
npm install
npm run build
npm start
```

The hosting provider should run `npm start` and provide its `PORT` environment variable. The backend reads `backend/.env` locally, or the equivalent hosting environment variables in production.

Set these environment variables in the hosting dashboard:

```env
OPENAI_API_KEY=your_openai_key
OPENAI_MODEL=gpt-4o-mini
OPENAI_TRANSCRIPTION_MODEL=gpt-4o-mini-transcribe
VITE_PUBLIC_APP_URL=https://your-production-domain.example
```

`VITE_PUBLIC_APP_URL` is read during the frontend build. It must be the public HTTPS URL with no trailing slash. QR codes then point to:

```text
https://your-production-domain.example/store/<businessId>
```

SQLite is the source of truth for accounts, customers, stores, products, orders, and attendance. On the first startup, the backend imports the existing `backend/data.json` into `backend/appcraft.sqlite`. Set `SQLITE_PATH` to a file on a persistent disk in production; ephemeral filesystems can lose the database during a restart. Node.js 22.5 or newer is required by the SQLite driver.