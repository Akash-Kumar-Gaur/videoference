# LiveKit Video Call

A real-time video call web app built with [LiveKit Cloud](https://livekit.io/) (free tier). Two independently deployable packages:

| Folder | Stack | Role |
|--------|--------|------|
| `server/` | Node.js + Express + TypeScript | Issues signed LiveKit JWT access tokens |
| `web/` | React + Vite + TypeScript | Join UI + LiveKit `VideoConference` room |

There is no user authentication yet — participants enter a free-text name and room name.

## Get LiveKit Cloud credentials

1. Create a free account at [https://cloud.livekit.io](https://cloud.livekit.io).
2. Create a project (or open an existing one).
3. Open **Settings → Keys** and copy:
   - **API Key** → `LIVEKIT_API_KEY`
   - **API Secret** → `LIVEKIT_API_SECRET`
   - **WebSocket URL** (looks like `wss://your-project.livekit.cloud`) → `LIVEKIT_URL` / `VITE_LIVEKIT_URL`

## Run locally

### 1. Token server

```bash
cd server
cp .env.example .env
# Fill in LIVEKIT_API_KEY, LIVEKIT_API_SECRET, LIVEKIT_URL, FRONTEND_URL, PORT
npm install
npm run dev
```

The server listens on `http://localhost:3001` by default and exposes:

- `POST /api/token` — body `{ "roomName": string, "participantName": string }` → `{ "token": string }`
- `GET /health` — health check

### 2. Frontend

In a second terminal:

```bash
cd web
cp .env.example .env
# Set VITE_LIVEKIT_URL to your wss:// LiveKit URL
# Set VITE_TOKEN_SERVER_URL to http://localhost:3001
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`), enter a name + room, and click **Join Call**.

Both people join the same room name to see each other. Allow camera/microphone when the browser prompts.

## Deploy

Deploy `server` and `web` separately so each can scale and restart on its own.

### Server → Railway

1. Push this repo to GitHub (or connect the local folder).
2. In [Railway](https://railway.app), create a new project → **Deploy from GitHub** (or CLI).
3. Set the **Root Directory** to `server`.
4. Add environment variables:

   | Variable | Example |
   |----------|---------|
   | `LIVEKIT_API_KEY` | from LiveKit Cloud |
   | `LIVEKIT_API_SECRET` | from LiveKit Cloud |
   | `LIVEKIT_URL` | `wss://your-project.livekit.cloud` |
   | `FRONTEND_URL` | your deployed web origin, e.g. `https://your-app.vercel.app` |
   | `PORT` | Railway usually injects this; you can leave it unset |

5. Build/start (already in `server/package.json` + `server/railway.toml`):
   - Build: `npm install && npm run build`
   - Start: `npm start`
6. Copy the public Railway URL (e.g. `https://your-server.up.railway.app`).

### Web → Vercel

1. Import the repo in [Vercel](https://vercel.com).
2. Set **Root Directory** to `web`.
3. Framework preset: Vite (default build `npm run build`, output `dist`).
4. Environment variables:

   | Variable | Value |
   |----------|--------|
   | `VITE_LIVEKIT_URL` | `wss://your-project.livekit.cloud` |
   | `VITE_TOKEN_SERVER_URL` | your Railway server URL, no trailing slash |

5. Deploy, then update the server’s `FRONTEND_URL` to the Vercel origin so CORS allows token requests.

### Web → Railway (optional)

Same idea as the server:

1. New Railway service, root directory `web`.
2. Build: `npm install && npm run build`
3. Start: `npx vite preview --host 0.0.0.0 --port $PORT`  
   (or serve `dist` with any static file server)
4. Set `VITE_LIVEKIT_URL` and `VITE_TOKEN_SERVER_URL` as build-time env vars (Vite embeds `VITE_*` at build time).

## Project structure

```
livekit-video-call/
├── README.md
├── server/                 # Token API (Railway)
│   ├── .env.example
│   ├── package.json
│   ├── railway.toml
│   ├── tsconfig.json
│   └── src/index.ts
└── web/                    # React client (Vercel / Railway)
    ├── .env.example
    ├── package.json
    ├── vercel.json
    └── src/
        ├── App.tsx
        ├── App.css
        └── main.tsx
```

## Security notes

- Never commit real API secrets. Only `.env.example` files are checked in.
- The token server is the only place that should hold `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET`.
- The browser only receives short-lived room-scoped JWTs.
