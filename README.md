# AKAK DIDDY

Live room betting odds — **the more people bet on a room, the lower the payout** (parimutuel-style). Kalshi-inspired dark UI.

## Rooms

- **1–10**, **31–37**, **41**, **420**

## Run locally

1. Install and start the API (in one terminal):

```bash
cd server && npm install && npm start
```

Runs on **http://localhost:3001**

2. Install and start the client (in another terminal):

```bash
cd client && npm install && npm run dev
```

Runs on **http://localhost:5173** and proxies `/api` to the server.

3. Open **http://localhost:5173** — place bets and watch odds update every 2 seconds.

## Deploy (get a public link)

See **[DEPLOY.md](./DEPLOY.md)** for two ways to get a **public link** that anyone can open in their browser to bet:

- **Render**: One deploy → one permanent URL (e.g. `https://akak-diddy-xxxx.onrender.com`). Same URL serves the app and the API.
- **ngrok**: Run the app locally and expose it with a tunnel for a temporary public link.

The app is built so **one URL** serves both the site and the API: no separate frontend/backend URLs. Everyone who opens the link shares the same live odds and transactions.
