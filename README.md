# Perch

Perch above the noise and watch Solana's long tail in one place.

## Stack
- Frontend: React 19 + TypeScript + Vite
- Backend: Cloudflare Worker (`/api/*` proxy to CoinGecko)

## Setup & Deploy
```sh
npm ci
npm run build
npm test
npm run deploy
```

Configure `COINGECKO_PRO_API_KEY` as a Cloudflare Worker secret before deploying.
