# Perch

**Perch above the noise and watch Solana's long tail in one place.**

Discover Solana tokens and keep a watchlist on your own device — no account, no signing.

Live: https://long-tail-app.lixiang040608.workers.dev

## Features
- **Discover** — trending pools and new pools, deduped by mint, with pool liquidity and 24h pool volume. Sort by movers or volume, or paste a mint to jump straight to a token.
- **Token detail** — full mint, the specific pool, and USD price history. New pools are labelled when their history is short.
- **Watchlist** — saved in this browser only, no account required.
- **Wallet** — Solana Wallet Standard connect/disconnect. Read-only: nothing is signed, nothing is uploaded.

## Stack
- **Frontend**: React 19 + TypeScript + Vite
- **Backend**: Cloudflare Worker (Workers Static Assets) serving the app and a same-origin `/api/*` proxy to CoinGecko. The API key is stored as a Worker secret and never reaches the browser.

## Develop & Deploy
```sh
npm ci
npm run dev      # builds and runs wrangler dev
npm test
npm run build
npm run deploy   # builds and deploys the Worker
```

Set the API key as a Cloudflare Worker secret before deploying:

```sh
npx wrangler secret put COINGECKO_PRO_API_KEY
```

## Notes
Prices come from on-chain pool data and may lag. Not financial advice.
