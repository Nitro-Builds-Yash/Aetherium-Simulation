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
│
├── client/                          # React 18 Web3 Frontend
│   ├── public/                      # Static assets & html entrypoint
│   └── src/
│       ├── components/
│       │   ├── Navbar.js            # Header navigation & live price ticker
│       │   ├── Dashboard.js         # Central hub & live market chart
│       │   ├── MineCoin.js          # Interactive PoW node & telemetry HUD
│       │   ├── BuyCoin.js           # Instant fiat-to-token gateway
│       │   ├── TransferCoin.js      # Zero-fee P2P wallet transfers
│       │   ├── StakingVault.js      # 8.5% APY liquidity vault
│       │   ├── TransactionHistory.js # Auditable blockchain transaction ledger
│       │   ├── Leaderboard.js       # Top holders ranking matrix
│       │   └── Login.js / Signup.js # User authentication
│       ├── workers/
│       │   └── miner.worker.js      # SHA-256 nonce search off the main thread
│       ├── context/
│       │   └── AuthContext.js       # Auth state, market feed, live notifications
│       ├── index.css                # CSS design system & animations
│       ├── App.js                   # Routing & protected routes
│       └── index.js                 # DOM entrypoint
│
└── server/                          # Node.js + Express + Socket.io Backend
    ├── models/                      # User & Transaction Mongoose schemas
    ├── routes/                      # REST endpoints for Auth, Wallet, and Ledger
    ├── middleware/                  # JWT authentication middleware
    ├── lib/                         # Config, price oracle, PoW verifier, staking math
    ├── test/                        # node:test unit + API integration tests
    ├── app.js                       # Express app, security middleware, Socket.IO
    ├── server.js                    # Entry point: DB connection + market feed
    ├── package.json                 # Backend dependencies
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
*Client application launches on `http://localhost:3000`.*

*Set `REACT_APP_SERVER_URL` if the backend is not on `http://localhost:5000`.*

### Running Tests
```bash
cd server
npm test                                                            # unit tests
MONGO_TEST_URI=mongodb://127.0.0.1:27017/aetherium_test npm test    # + API integration tests
```
The integration suite covers auth, mining (including cheating attempts), transfers (including a 10-request double-spend race), live socket notifications, buying, staking yield and the leaderboard. GitHub Actions runs everything on every push against a MongoDB service container, along with `npm audit`, the client build and the Docker images.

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
- Dependencies are kept current (Mongoose 9, zero known production vulnerabilities), and CI fails on high-severity advisories.
