# Equity Ease

Equity Ease is a full-stack stock portfolio tracker with watchlists, price alerts, market data, and portfolio analytics.

## Requirements

- Node.js 18 or newer
- A Firebase project with Firestore enabled
- Optional: Redis for shared caching (the server uses an in-memory cache when Redis is not configured)

## Setup

1. Install the frontend dependencies:

   ```bash
   cd client
   npm install
   ```

2. Configure the backend:

   ```bash
   cd ../server
   npm install
   copy .env.example .env
   ```

   Fill in the Firebase credentials and a long, random `JWT_SECRET` in `server/.env`. Do not commit this file or any Firebase service-account key.

3. Start the backend in one terminal:

   ```bash
   cd server
   npm run dev
   ```

4. Start the frontend in another terminal:

   ```bash
   cd client
   npm run dev
   ```

Open the address printed by Vite (normally `http://localhost:5173`).

## Checks

```bash
cd client
npm run lint
npm run build

cd ../server
npm test
```

## Deployment

The frontend uses `/api` by default, so Vite forwards requests locally during development. For a separate deployed backend, set `VITE_API_URL` to its API base URL, for example `https://api.example.com/api`. Configure `CORS_ORIGIN` on the backend with the frontend’s origin.
