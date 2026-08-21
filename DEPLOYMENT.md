# Production Deployment

The frontend is deployed on Vercel and the backend is deployed on Render. The frontend uses `VITE_API_URL` to call the Render API, while `VITE_PUBLIC_APP_URL` is the Vercel URL used in QR codes.

## Build and start

### Vercel frontend

Set the project root to the repository root and use:

```bash
npm install
npm run build
```

Set these Vercel environment variables before building:

```env
VITE_PUBLIC_APP_URL=https://your-frontend.vercel.app
VITE_API_URL=https://your-backend.onrender.com
```

### Render backend

Set the Render root directory to `backend`, use Node.js 22.5 or newer, and configure:

```text
Build command: npm install
Start command: npm start
```

Set these Render environment variables:

```env
FRONTEND_URL=https://your-frontend.vercel.app
SQLITE_PATH=/var/data/appcraft.sqlite
OPENAI_API_KEY=your_openai_key
OPENAI_MODEL=gpt-4o-mini
OPENAI_VISION_MODEL=gpt-4o-mini
OPENAI_TRANSCRIPTION_MODEL=gpt-4o-mini-transcribe
SARVAM_API_KEY=your_sarvam_key
SARVAM_CHAT_MODEL=sarvam-105b-conversations
SARVAM_STT_MODEL=saaras:v3
SARVAM_TTS_MODEL=bulbul:v2
SARVAM_TTS_SPEAKER=anushka
```

`VITE_PUBLIC_APP_URL` is read during the frontend build. It must be the public HTTPS URL with no trailing slash. QR codes then point to:

```text
https://your-production-domain.example/store/<businessId>
```

`VITE_API_URL` must be the public Render backend URL with no trailing slash. SQLite is the source of truth for accounts, customers, stores, products, orders, and attendance. Attach a Render persistent disk mounted at `/var/data`; otherwise `/var/data/appcraft.sqlite` can be lost when the service restarts. On the first startup, the backend imports the existing `backend/data.json` into SQLite. Node.js 22.5 or newer is required by the SQLite driver.