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

For the current test phase, business data and orders remain in `backend/data.json`. Use a persistent disk or commit-safe database storage on the hosting provider; ephemeral filesystems can lose this file during a restart.