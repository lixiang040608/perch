# Perch

**Perch above the noise and watch Solana's long tail in one place.**

Discover Solana tokens and keep a watchlist on your own device — no account, no signing.

Live: https://long-tail-app.lixiang040608.workers.dev

## Features
- **Discover** — trending pools and new pools, deduped by mint, with pool liquidity and 24h pool volume. Sort by movers or volume, or paste a mint to jump straight to a token.
- **Token detail** — full mint, the specific pool, and USD price history. New pools are labelled when their history is short.
- **Watchlist** — saved in this browser only, no account required.
- **Wallet** — Solana Wallet Standard connect/disconnect. Read-only: nothing is signed, nothing is uploaded.

## Screenshots

### Discover

![Trending Solana pools with prices, liquidity and 24-hour volume](screenshots/perch-discover.png)

### Token detail

![Concentric pool metrics and its 24-hour USD price chart](screenshots/perch-detail.png)

### Watchlist

![Guest watchlist with three saved Solana tokens and their prices](screenshots/perch-watchlist.png)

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

## How CoinGecko API is used
CoinGecko's onchain API is the core data source: trending pools and newly
created pools on Solana, token lookup by mint address, and 24h/7d USD price
history for the detail view. All calls go through a same-origin `/api/*`
proxy in the Cloudflare Worker, so the API key stays server-side as a Worker
secret and never ships to the browser. Market data shown in the app is
attributed to CoinGecko in the UI footer and on the token detail page.

## How Solana is used
Perch is built around Solana's long tail: discovery is over Solana DEX pools
and tokens identified by mint address, deep links are per-mint
(`#/token/<mint>`), and users can connect a Solana wallet via the Wallet
Standard (read-only — nothing is signed or uploaded) to scope their watchlist.

## Notes
Prices come from on-chain pool data and may lag. Not financial advice.
