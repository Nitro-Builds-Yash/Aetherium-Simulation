<p align="center">
  <img src="client/public/logo512.png" width="100" height="100" alt="Aetherium Logo" style="border-radius: 25px; box-shadow: 0 0 35px #a855f7;" />
</p>

<h1 align="center">AETHERIUM PROTOCOL ($ATH)</h1>

<p align="center">
  <b>Full-Stack Simulated Cryptocurrency Ecosystem & Proof-of-Work Mining Engine</b>
</p>

<p align="center">
  <a href="#"><img src="https://img.shields.io/badge/Network-Aether%20Testnet%20v2.4-9333ea?style=for-the-badge&logo=polygon&logoColor=white" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Consensus-SHA--256%20PoW-06b6d4?style=for-the-badge&logo=bitcoin&logoColor=white" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Yield-8.5%25%20APY%20Vault-10b981?style=for-the-badge&logo=ethereum&logoColor=white" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Status-Active%20Testnet-f59e0b?style=for-the-badge" /></a>
  <a href="../../actions/workflows/ci.yml"><img src="https://github.com/Nitro-Builds-Yash/Aetherium-Simulation/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
</p>

---

```
  █████╗ ███████╗████████╗██╗  ██╗███████╗██████╗ ██╗██╗   ██╗███╗   ███╗
 ██╔══██╗██╔════╝╚══██╔══╝██║  ██║██╔════╝██╔══██╗██║██║   ██║████╗ ████║
 ███████║█████╗     ██║   ███████║█████╗  ██████╔╝██║██║   ██║██╔████╔██║
 ██╔══██║██╔══╝     ██║   ██╔══██║██╔══╝  ██╔══██╗██║██║   ██║██║╚██╔╝██║
 ██║  ██║███████╗   ██║   ██║  ██║███████╗██║  ██║██║╚██████╔╝██║ ╚═╝ ██║
 ╚═╝  ╚═╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝ ╚═════╝ ╚═╝     ╚═╝
```

---

## Overview

**Aetherium ($ATH)** is a modern cryptocurrency simulation platform designed with a high-end Web3 interface, real-time hardware telemetry HUDs, live WebSocket price oracles, automated liquidity staking, and an auditable blockchain ledger.

---

## Architectural Workflow

```mermaid
flowchart LR
    A["User Registration\n(+100 ATH Bonus)"] --> B["PoW Mining Node\n(SHA-256 Engine)"]
    B -->|"Earn +5 ATH"| C["Wallet Balance\n(Live USD Oracle)"]
    C --> D["Staking Vault\n(8.5% APY Compounding)"]
    C --> E["P2P Transfer\n(Sub-Second Execution)"]
    C --> F["Leaderboard\n(Rankings & Analytics)"]
    D -->|"Passive Emissions"| C
```

---

## Core System Modules

| Module | Architecture & Protocol | Interface & Graphics |
| :--- | :--- | :--- |
| **Proof-of-Work Mining Engine** | Server-issued block templates; a Web Worker searches nonces with real SHA-256 (Web Crypto) and the server re-hashes to verify the `0000*` difficulty. Fixed 5 ATH reward, replay-protected. | Telemetry HUD with measured hashrate, live hash stream, auto-mine, and a live feed of blocks mined across the network. |
| **Real-Time Price Oracle** | WebSocket streaming engine broadcasting periodic market variations with supply/demand drift. | Chart.js glowing area chart with custom dark tooltips and volume trends. |
| **Liquidity Staking Vault** | Yield accrues continuously at 8.5% APY and compounds into the position on every stake/unstake. | Interactive tab controls with a live, ticking accrued-yield counter. |
| **P2P Transfer Network** | Race-safe atomic settlement with zero fees; recipients get an instant push notification over an authenticated socket. | Live recipient lookup, 25/50/MAX shortcuts, recent recipients and a review step before sending. |
| **Audit Ledger** | Permanent transaction indexing linked by unique cryptographic transaction hashes. | Multi-tier filterable data table with status badges and timestamping. |
| **Rankings Leaderboard** | Aggregation pipeline ranking users by total holdings (wallet + staked). | Ranking table with custom tier badges and wallet address masking. |

---

## Visual Design System

- **Glassmorphism:** Multi-layered frosted glass panels (`backdrop-filter: blur(28px)`) with subtle gradient borders.
- **Color Palette:** Deep space backgrounds (`#030712`, `#080c1d`) with high-contrast `#a855f7` (Violet) and `#06b6d4` (Cyan) accents.
- **Typography:** *Outfit* for clean UI readability and *JetBrains Mono* for cryptographic data and numbers.

---

## Directory Structure

```
Aetherium-Simulation/
├── .github/workflows/ci.yml         # CI: server tests + MongoDB, audit, client build, Docker
├── docker-compose.yml               # One-command stack: MongoDB + API + web app
├── docs/
│   ├── AETHERIUM_PROJECT_AND_INTERVIEW_MANUAL.pdf   # Architecture & interview guide
│   └── generate_pdf.py              # Regenerates the manual (reportlab)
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

---

## Getting Started

### Prerequisites
- **Node.js** (v20.19 or higher; Node 22 recommended)
- **MongoDB** (Local instance or MongoDB Atlas connection string)

### Quick start with Docker
```bash
docker compose up --build
```
*Starts MongoDB, the API on `http://localhost:5000` and the app on `http://localhost:3000`.*

### 1. Start Backend Server
```bash
cd server
npm install
cp .env.example .env   # then set JWT_SECRET to a long random string
node server.js
```
*Server starts on `http://localhost:5000` with WebSocket support enabled.*

### 2. Start Frontend Application
```bash
cd ../client
npm install
npm start
```
*Vite dev server launches on `http://localhost:3000` (instant start, hot reload).*

*Set `VITE_SERVER_URL` (e.g. in `client/.env`) if the backend is not on `http://localhost:5000`. `npm run build` outputs to `client/build/`, and `npm run lint` runs ESLint.*

### Running Tests
```bash
cd server
npm test                                                            # unit tests
MONGO_TEST_URI=mongodb://127.0.0.1:27017/aetherium_test npm test    # + API integration tests
```
The integration suite covers auth, mining (including cheating attempts), transfers (including a 10-request double-spend race), live socket notifications, buying, staking yield and the leaderboard. GitHub Actions runs everything on every push against a MongoDB service container, along with `npm audit`, the client build and the Docker images.

---

## Documentation

The [Architecture & Interview Manual](docs/AETHERIUM_PROJECT_AND_INTERVIEW_MANUAL.pdf) explains the design decisions (server-verified PoW, double-spend protection, real-time rooms) with code walkthroughs and interview Q&A. Regenerate it with `python docs/generate_pdf.py` (requires `pip install reportlab`).

---

## API Reference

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

### Real-Time Events (Socket.IO)
| Event | Audience | Payload |
| :--- | :--- | :--- |
| `priceSnapshot` | on connect | `{ price, history }` (last hour) |
| `priceUpdate` | everyone, every 8s | `{ price, point }` |
| `network:block` | everyone | `{ blockHeight, miner, reward, txHash, nonce, time }` |
| `wallet:received` | recipient only (JWT room) | `{ from, amount, txHash, time }` |

Pass the JWT as `io(url, { auth: { token } })` to join your private room.

### Security Notes
- Balances only change through atomic, conditional MongoDB updates, so concurrent requests can't double-spend.
- Mining rewards are fixed server-side, and each PoW challenge is bound to one user, expires after 5 minutes and can only be redeemed once.
- Login returns the same error for unknown users and wrong passwords, and inputs are type-checked to block NoSQL operator injection.
- Helmet security headers, a 10 kB JSON body limit, and rate limits (20 auth attempts per 15 min per IP, 300 API requests per minute).
- Dependencies are kept current (Mongoose 9, React Router 7, Vite 8): `npm audit` reports **0 vulnerabilities** in both apps, and CI fails on any high-severity advisory.

### Supply-Chain Protection
- **Install scripts are disabled** (`.npmrc` → `ignore-scripts=true`, `npm ci --ignore-scripts` in CI and Docker). Most npm malware, including the 2026 axios and ChainDrop attacks, runs through `postinstall` hooks; no dependency here needs them.
- **Registry signatures are verified** on every CI run (`npm audit signatures`).
- **GitHub Actions are pinned to commit SHAs** and the workflow token is read-only, so a hijacked action tag can't inject code or push to the repo.
- Lockfiles are committed and installed with `npm ci`, so every machine gets exactly the reviewed versions.
