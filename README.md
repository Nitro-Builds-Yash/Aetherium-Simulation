# Aetherium

[![CI](https://github.com/Nitro-Builds-Yash/Aetherium-Simulation/actions/workflows/ci.yml/badge.svg)](https://github.com/Nitro-Builds-Yash/Aetherium-Simulation/actions/workflows/ci.yml)

A simulated cryptocurrency (ATH) you can mine, buy, send and stake, built with React, Node, MongoDB and Socket.IO. Nothing here is real money; I built it to work through the parts of a crypto app that are easy to get wrong, such as proof-of-work verification, double-spend protection and real-time updates.

## What it does

- **Mining.** The server issues a block template; a Web Worker in the browser searches for a nonce with real SHA-256 and the server re-hashes to check it. Each challenge belongs to one user, expires after 5 minutes and can be redeemed once, and the reward (5 ATH) is set by the server.
- **Live price.** A simulated price feed is pushed over WebSockets every few seconds and charted on the dashboard.
- **Transfers.** Send ATH to a username or `0x` address. Balance updates are atomic, so concurrent requests can't double-spend, and the recipient gets a live notification.
- **Staking.** Staked ATH earns 8.5% a year, accrued continuously.
- **Ledger and leaderboard.** Every transaction gets a hash; the ledger can be filtered, searched and exported to CSV, and the leaderboard ranks holders by wallet plus staked balance.

New accounts start with 100 ATH.

```mermaid
flowchart LR
    A["Sign up (+100 ATH)"] --> B["Mine (SHA-256 PoW)"]
    B -->|"+5 ATH"| C["Wallet"]
    C --> D["Stake (8.5% APY)"]
    C --> E["Send to another user"]
    C --> F["Leaderboard"]
    D -->|"yield"| C
```

## Project layout

```
Aetherium-Simulation/
├── .github/workflows/ci.yml         # CI: server tests + MongoDB, audit, client build, Docker
├── docker-compose.yml               # One-command stack: MongoDB + API + web app
│
├── client/                          # React 18 + Vite frontend
│   ├── Dockerfile / nginx.conf      # Production build served by nginx
│   ├── index.html / vite.config.js  # Vite entry point and config
│   ├── public/                      # Static assets (icons, manifest)
│   └── src/
│       ├── pages/                   # One file per route
│       │   ├── Dashboard.js         # Portfolio, live chart, quick actions
│       │   ├── MineCoin.js          # PoW mining terminal + network block feed
│       │   ├── BuyCoin.js           # Fiat-to-token gateway
│       │   ├── TransferCoin.js      # P2P transfers with review step
│       │   ├── StakingVault.js      # 8.5% APY vault
│       │   ├── TransactionHistory.js # Ledger: filters, search, CSV export
│       │   ├── Leaderboard.js       # Top holders + your rank
│       │   └── Login.js / Signup.js # Authentication
│       ├── components/              # Shared UI: Navbar, TxTable, PasswordInput
│       ├── context/AuthContext.js   # Auth state, market feed, live notifications
│       ├── workers/miner.worker.js  # SHA-256 nonce search off the main thread
│       ├── utils/format.js          # Number, time and transaction formatting
│       ├── App.js                   # Routes & route guards
│       └── index.css                # Design system & responsive styles
│
└── server/                          # Node.js + Express + Socket.IO API
    ├── Dockerfile
    ├── app.js                       # Express app, security middleware, sockets
    ├── server.js                    # Entry point: DB connection + market feed
    ├── lib/                         # Config, price oracle, PoW verifier, staking math
    ├── middleware/auth.js           # JWT authentication
    ├── models/                      # User & Transaction schemas
    ├── routes/                      # Auth, wallet and transaction endpoints
    ├── test/                        # Unit + API integration tests
    └── .env.example                 # Configuration template
```

## Running it

You need Node.js 20.19 or newer (22 recommended) and MongoDB, either local or Atlas.

### With Docker
```bash
docker compose up --build
```
Starts MongoDB, the API on `http://localhost:5000` and the app on `http://localhost:3000`.

### Without Docker

Server:
```bash
cd server
npm install
cp .env.example .env   # then set JWT_SECRET to a long random string
node server.js
```
Server starts on `http://localhost:5000` with WebSocket support enabled.

Client:
```bash
cd ../client
npm install
npm start
```
Vite dev server launches on `http://localhost:3000` (instant start, hot reload).

Set `VITE_SERVER_URL` (e.g. in `client/.env`) if the backend is not on `http://localhost:5000`. `npm run build` outputs to `client/build/`, and `npm run lint` runs ESLint.

### Tests
```bash
cd server
npm test                                                            # unit tests
MONGO_TEST_URI=mongodb://127.0.0.1:27017/aetherium_test npm test    # + API integration tests
```
The integration suite covers auth, mining (including cheating attempts), transfers (including a 10-request double-spend race), live socket notifications, buying, staking yield and the leaderboard. GitHub Actions runs everything on every push against a MongoDB service container, along with `npm audit`, the client build and the Docker images.

## API

All `/api/wallet/*` and `/api/transactions/*` routes require `Authorization: Bearer <JWT>` and act on the logged-in account only.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/api/auth/signup` | Create an account (+100 ATH welcome bonus) |
| POST | `/api/auth/login` | Returns a 7-day JWT |
| GET | `/api/wallet/profile` | Balance, staked amount and pending yield |
| GET | `/api/wallet/mine/challenge` | Get a signed block template `{ challenge, seed, difficulty }` |
| POST | `/api/wallet/mine` | Submit `{ challenge, nonce }`; the server checks `SHA-256(seed + nonce)` |
| POST | `/api/wallet/buy` | `{ fiatAmount }`, priced at the live oracle rate |
| POST | `/api/wallet/transfer` | `{ recipientIdentifier, amount }` (username or `0x` address) |
| POST | `/api/wallet/stake` | `{ action: 'stake' \| 'unstake', amount }` |
| GET | `/api/wallet/resolve?q=` | Look up a recipient by username or `0x` address |
| GET | `/api/wallet/leaderboard` | Top 10 by total holdings, plus your own rank |
| GET | `/api/transactions` | Your last 50 transactions |
| GET | `/api/transactions/ledger/recent` | Global ledger feed |
| GET | `/api/market/stats` | Current price and history (public) |
| GET | `/api/health` | Server and database status (public) |

### Socket.IO events
| Event | Audience | Payload |
| :--- | :--- | :--- |
| `priceSnapshot` | on connect | `{ price, history }` (last hour) |
| `priceUpdate` | everyone, every 8s | `{ price, point }` |
| `network:block` | everyone | `{ blockHeight, miner, reward, txHash, nonce, time }` |
| `wallet:received` | recipient only (JWT room) | `{ from, amount, txHash, time }` |

Pass the JWT as `io(url, { auth: { token } })` to join your private room.

## Security
- Balances only change through atomic, conditional MongoDB updates, so concurrent requests can't double-spend.
- Mining rewards are fixed server-side, and each PoW challenge is bound to one user, expires after 5 minutes and can only be redeemed once.
- Login returns the same error for unknown users and wrong passwords, and inputs are type-checked to block NoSQL operator injection.
- Helmet security headers, a 10 kB JSON body limit, and rate limits (20 auth attempts per 15 min per IP, 300 API requests per minute).
- Dependencies are kept current (Mongoose 9, React Router 7, Vite 8): `npm audit` reports 0 vulnerabilities in both apps, and CI fails on any high-severity advisory.

### Supply chain
- Install scripts are disabled (`.npmrc` → `ignore-scripts=true`, `npm ci --ignore-scripts` in CI and Docker). Most npm malware, including the 2026 axios and ChainDrop attacks, runs through `postinstall` hooks; no dependency here needs them.
- Registry signatures are verified on every CI run (`npm audit signatures`).
- GitHub Actions are pinned to commit SHAs and the workflow token is read-only, so a hijacked action tag can't inject code or push to the repo.
- Lockfiles are committed and installed with `npm ci`, so every machine gets exactly the reviewed versions.
