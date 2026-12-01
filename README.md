# CricAuction – Cricket League Management System (Dosti Premier League / DPL)

![CricAuction Brand](frontend/public/cricauction-logo.svg)

> **CricAuction** (originally built as **Dosti Premier League / DPL**) is a full-stack cricket league management platform featuring real-time player auctions, configurable private leagues, franchise & squad building, manual daily points updates with audit trails, fantasy match scoring, competitive leaderboards, and a post-season treat tracker.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Main Implemented Features](#2-main-implemented-features)
3. [Roles & Permissions](#3-roles--permissions)
4. [League & Auction Mechanics](#4-league--auction-mechanics)
5. [Technology Stack](#5-technology-stack)
6. [Architecture Diagram](#6-architecture-diagram)
7. [Project Folder Structure](#7-project-folder-structure)
8. [Database Architecture](#8-database-architecture)
9. [API & WebSocket Reference](#9-api--websocket-reference)
10. [Local Installation & Setup](#10-local-installation--setup)
11. [Environment Variable Configuration](#11-environment-variable-configuration)
12. [Cloud Deployment (Neon, Render, Vercel)](#12-cloud-deployment-neon-render-vercel)
13. [Build & Testing Commands](#13-build--testing-commands)
14. [Security Considerations](#14-security-considerations)
15. [Planned Future Improvements](#15-planned-future-improvements)
16. [Author & Repository](#16-author--repository)

---

## 1. Project Overview

CricAuction streamlines the complete lifecycle of a private fantasy cricket tournament:

1. A user registers/logs in and creates a private league with configurable team capacity, budget purse, squad size thresholds, and auction timer.
2. Friends join using a unique 6-character invitation code and claim their own franchise.
3. The Super Admin curates the player catalogue and handpicks the auction pool with a configurable player limit.
4. Franchise owners enter the real-time WebSocket auction room to bid on nominated players until squads are assembled.
5. Throughout the season, franchise owners log daily manual player points (strictly validated against their own squad) or simulate/score IPL matches, with Captain (`2x`) and Vice-Captain (`1.5x`) multipliers applied.
6. The leaderboard automatically ranks franchises and tracks the bottom-ranked owner responsible for hosting the post-season treat, decided by a venue poll.

---

## 2. Main Implemented Features

- **JWT Authentication & Profile Management**: Registration, login, current-user session verification (`/api/auth/me`), profile updates, and password changes.
- **Configurable League Creation**: Choose planned participant counts (`2`, `3`, `4`, `5`, `6`, `8`, or custom), maximum member limits, starting purse (₹ Crore), min/max squad sizes, and custom auction timers (`10s`, `15s`, `20s`, `30s`, `45s`, `60s`, or custom).
- **Private Invite Flow**: Unique 6-character invite code generation with strict capacity enforcement.
- **Super Admin Dashboard & Controls**: Dedicated `/admin` command center displaying member capacity, open slots, franchise count, registered players, selected auction pool size, sold/unsold tallies, and total fantasy points.
- **Admin-Controlled Player Management**: Full player CRUD (`/api/admin/players`), active/inactive toggling, search and multi-criteria filtering (role, team, country, overseas status, price range), plus optional seeding and CSV import endpoints.
- **Custom Auction Pool & Player Selection Limit**: Configure auction name, description, timer, minimum bid increment, and player pool limits (`20`, `30`, `40`, `50`, `ALL`, or custom). Handpick players and lock/unlock the pool before bidding begins.
- **Live STOMP WebSocket Auction Room**: Real-time nomination (`/nominate`, `/nominate-next`), live bidding (`/bid`), server-authoritative countdown ticks, purse & squad-size validation, sold/unsold settlement, re-auctioning (`/re-auction/{lotId}`), and auction history.
- **Franchise & Squad Management**: Inspect any franchise's squad, role distribution, remaining purse, total spent, and assign Captain (`2x`) and Vice-Captain (`1.5x`).
- **Daily Manual Points Update & Audit Trail**: Franchise owners submit and edit daily points strictly for players purchased by their own franchise. Every insert, edit, and Super Admin correction is permanently recorded in `player_points_history`.
- **Match Centre & Fantasy Scoring Engine**: View IPL fixtures, submit/view scorecards, simulate match performances, and compute fantasy points from `scoring_rules`.
- **Automatic Leaderboard & Season Stats**: Real-time leaderboard updates pushed over STOMP WebSockets, tie-breaking, and season statistics.
- **Treat Tracker & Venue Poll**: Highlights the lowest-ranked franchise owner on the hook for the post-season treat and enables league members to vote on treat venues.

---

## 3. Roles & Permissions

| Capability | Super Admin (`ROLE_SUPER_ADMIN`) | Normal User / Franchise Owner (`ROLE_USER`) |
| :--- | :---: | :---: |
| Register, Login, Manage Own Profile & Password | Yes | Yes |
| Create or Join Private Leagues | Yes | Yes |
| Participate in Live Auction & Place Bids | Yes | Yes |
| View Player Catalogue, Squads, Matches, Leaderboard | Yes | Yes |
| Assign Own Franchise Captain (`2x`) & Vice-Captain (`1.5x`) | Yes | Yes |
| Submit / Edit Daily Points for **Own** Purchased Players | Yes | Yes |
| Vote in Treat Venue Poll | Yes | Yes |
| Access `/admin` Dashboard & `/api/admin/**` Endpoints | **Yes** | **No (`403 Forbidden`)** |
| Add, Edit, Toggle Active, or Delete Catalogue Players | **Yes** | **No** |
| Create Auction, Set Pool Limit, Select/Lock Auction Players | **Yes** | **No** |
| Perform Official Admin Points Corrections (`ADMIN_CORRECTION`) | **Yes** | **No** |
| Update Final Season Results & Treat Completion Status | **Yes** | **No** |

---

## 4. League & Auction Mechanics

- **Configurable League Creation & Maximum Capacity**: Super Admin configures `plannedParticipants`, `maxTeams` (validated so `maxTeams >= plannedParticipants`), `purseAmountCr`, `minSquadSize`, `maxSquadSize`, and `auctionTimerSeconds`.
- **Custom Auction Timer**: Supports quick presets (`10s`, `15s`, `20s`, `30s`, `45s`, `60s`) or custom durations, resetting on valid bids during the live auction.
- **Auction Player Selection Limit**: Enforced on the backend so selected players cannot exceed the configured `playerLimit`, and selections lock once the auction starts or is locked by the Super Admin.
- **Daily Points & Audit Trail**: Franchise owners cannot submit points for unowned players (`400 Bad Request`). Editing an entry updates `player_daily_points` while appending `CREATE`, `EDIT`, or `ADMIN_CORRECTION` logs in `player_points_history`.
- **Treat Tracker**: Tracks the bottom-ranked franchise, deficit to 3rd place, treat venue voting, and final season settlement (`final_season_results`).

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, React Router 7, Axios, Lucide React, Recharts, `@stomp/stompjs`, `sockjs-client` |
| **Backend** | Java 21, Spring Boot 3.4.2, Spring Security, JJWT (`0.12.6`), Spring Data JPA, Spring WebSocket (STOMP), Spring Actuator, Bean Validation, Lombok |
| **Database & Migrations** | PostgreSQL (15–18 / Neon Serverless Postgres), Flyway (`V1`–`V7`) |
| **Build & Deployment** | Maven, npm, Docker (Render), Vercel (`vercel.json`) |

---

## 6. Architecture Diagram

```mermaid
flowchart LR
  User["Browser Client (React + Vite on Vercel)"]
  API["Spring Boot REST API (Render Docker)"]
  WS["STOMP / SockJS Broker (/ws, /topic)"]
  Sec["Spring Security + JWT Filter"]
  DB["PostgreSQL / Neon DB (Flyway V1-V7)"]

  User -->|"HTTPS REST (/api/**)"| API
  User <-->|"WebSocket / SockJS (/ws)"| WS
  API --> Sec
  Sec -->|"JPA / Hibernate"| DB
  WS -->|"Live Auction & Leaderboard Broadcasts"| User
```

---

## 7. Project Folder Structure

```text
CricAuction/
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/dpl/
│       │   │   ├── config/          # WebMvcConfig (CORS), WebSocketConfig (STOMP)
│       │   │   ├── controller/      # Auth, League, Admin, Player, Auction, Squad, Points, Match, Leaderboard, TreatPoll, Health
│       │   │   ├── dto/             # Validated request/response DTOs
│       │   │   ├── entity/          # JPA entities mapped to Flyway tables
│       │   │   ├── enums/           # AuctionStatus, LeagueStatus, LotStatus, MatchStatus, PlayerRole, RuleCategory
│       │   │   ├── exception/       # GlobalExceptionHandler, BadRequestException, ResourceNotFoundException
│       │   │   ├── repository/      # Spring Data JPA repositories & PlayerSpecification
│       │   │   ├── security/        # SecurityConfig, JwtUtil, JwtAuthenticationFilter, SuperAdminInitializer
│       │   │   ├── service/         # Service interfaces, FantasyScoringEngine, and impls
│       │   │   └── websocket/       # AuctionWebSocketMessage payloads
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-prod.yml
│       │       └── db/migration/    # V1..V7 Flyway SQL scripts
│       └── test/java/com/dpl/       # DplApplicationTests, JwtUtilTest
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json
│   ├── vite.config.js
│   ├── public/
│   │   └── cricauction-logo.svg
│   └── src/
│       ├── api/client.js            # Axios instance & endpoint wrappers
│       ├── components/              # BrandLogo, Navbar, AdminRoute, ProtectedRoute, PlayerDetailModal
│       ├── context/AuthContext.jsx  # JWT auth state & role flags
│       ├── hooks/                   # useAuctionSocket.js, useLeaderboardSocket.js
│       └── pages/                   # Landing, Login, Register, Dashboard, Admin*, Auction, Squad, Points, Leaderboard, TreatTracker
├── .env.example
├── .gitignore
├── render.yaml
└── README.md
```

---

## 8. Database Architecture

Schema evolution is strictly managed by **Flyway** (`backend/src/main/resources/db/migration/V1__initial_schema.sql` through `V7__league_planned_participants.sql`) with Hibernate `ddl-auto: validate`:

| Migration | Tables Created / Altered | Purpose |
| :--- | :--- | :--- |
| `V1` | `users`, `leagues`, `league_members`, `franchises`, `players` | Core accounts, private leagues, invite codes, team purses, player catalogue |
| `V2` | `auctions`, `auction_lots`, `auction_bids`, `player_purchases` | Live auction state, lot tracking, bid audit log, franchise acquisitions |
| `V3` | `captain_nominations` | Franchise Captain (`2x`) and Vice-Captain (`1.5x`) nominations |
| `V4` | `scoring_rules`, `ipl_matches`, `match_player_performances`, `franchise_match_points` | Match fixtures, scorecards, fantasy scoring rules, per-match points |
| `V5` | `treat_venues`, `treat_votes` | Post-season treat venue options and member votes |
| `V6` | `auction_selected_players`, `player_daily_points`, `player_points_history`, `final_season_results` + `users.role`, `auctions` metadata | Super Admin RBAC, auction player pools, daily manual points, full audit trail, treat settlement |
| `V7` | `leagues.planned_participants` | Dynamic planned participant counts vs maximum capacity |

---

## 9. API & WebSocket Reference

### REST Endpoints
- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/change-password`
- **Leagues**: `POST /api/leagues`, `POST /api/leagues/join`, `GET /api/leagues/my`, `GET /api/leagues/{leagueId}`, `GET /api/leagues/{leagueId}/franchises`, `PUT /api/leagues/{leagueId}/settings`
- **Players (Public Auth)**: `GET /api/players`, `GET /api/players/{id}`, `GET /api/players/filter-options`, `POST /api/players/seed`, `POST /api/players/import-csv`, `POST /api/players/import-csv-text`
- **Super Admin (`/api/admin/**`, requires `ROLE_SUPER_ADMIN`)**:
  - `GET /api/admin/overview`
  - `POST /api/admin/players`, `PUT /api/admin/players/{playerId}`, `PUT /api/admin/players/{playerId}/toggle-active`, `DELETE /api/admin/players/{playerId}`
  - `POST /api/admin/auctions`, `GET /api/admin/auctions/{auctionId}`, `POST /api/admin/auctions/{auctionId}/select-players`, `GET /api/admin/auctions/{auctionId}/selected-players`, `PUT /api/admin/auctions/{auctionId}/lock`
  - `PUT /api/admin/points/{dailyPointId}`
  - `GET /api/admin/final-results/{leagueId}`, `PUT /api/admin/final-results/{leagueId}`
- **Live Auction**: `GET /api/auctions/{leagueId}`, `POST /api/auctions/{leagueId}/start`, `POST /api/auctions/{leagueId}/pause`, `POST /api/auctions/{leagueId}/nominate`, `POST /api/auctions/{leagueId}/nominate-next`, `POST /api/auctions/{leagueId}/bid`, `POST /api/auctions/{leagueId}/re-auction/{lotId}`, `GET /api/auctions/{leagueId}/history`
- **Squads**: `GET /api/leagues/{leagueId}/squads`, `GET /api/leagues/{leagueId}/squads/my`, `GET /api/leagues/{leagueId}/squads/{franchiseId}`, `POST /api/leagues/{leagueId}/squads/captain`
- **Daily Points & Audit**: `GET /api/points/my-players`, `POST /api/points/submit`, `GET /api/points/history`, `GET /api/points/league/{leagueId}`
- **Matches & Scoring**: `GET /api/matches`, `GET /api/matches/{matchId}`, `GET /api/matches/{matchId}/scorecard`, `POST /api/matches/{matchId}/scorecard`, `POST /api/matches/{matchId}/simulate`, `GET /api/scoring-rules`
- **Leaderboard & Treat Tracker**: `GET /api/leagues/{leagueId}/leaderboard`, `GET /api/leagues/{leagueId}/leaderboard/treat-tracker`, `GET /api/leagues/{leagueId}/leaderboard/season-stats`, `POST /api/leagues/{leagueId}/leaderboard/broadcast`, `GET /api/leagues/{leagueId}/treat-poll`, `POST /api/leagues/{leagueId}/treat-poll/vote`

### WebSocket / STOMP Configuration
- **Handshake Endpoint**: `/ws` (SockJS + native WebSocket enabled in `WebSocketConfig.java`)
- **Application Prefix**: `/app`
- **Broker Topics**:
  - `/topic/league/{leagueId}/auction` — Auction state transitions & bid updates
  - `/topic/league/{leagueId}/auction/tick` — Live countdown ticks
  - `/topic/league/{leagueId}/leaderboard` & `/topic/leagues/{leagueId}/leaderboard` — Live leaderboard refreshes

---

## 10. Local Installation & Setup

### Prerequisites
- Java **JDK 21**
- Apache **Maven 3.9+**
- **Node.js 18+** and **npm**
- **PostgreSQL 15–18**

### 1. Database Setup
Create a PostgreSQL database (default local configuration uses port `5433` and database `dpl_db`):

```sql
CREATE DATABASE dpl_db;
```

### 2. Backend Setup
```bash
cd backend
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/dpl_db
export SPRING_DATASOURCE_USERNAME=postgres
export SPRING_DATASOURCE_PASSWORD=your_password
export JWT_SECRET=$(openssl rand -base64 32)
export SUPER_ADMIN_USERNAME=admin
export SUPER_ADMIN_EMAIL=admin@example.com
export SUPER_ADMIN_PASSWORD=ChangeMe123!

mvn spring-boot:run
```
Flyway automatically runs `V1`–`V7` on startup. Verify at `http://localhost:8080/api/health`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Vite starts at `http://localhost:5173` and proxies `/api` and `/ws` to `http://127.0.0.1:8080` (`frontend/vite.config.js`).

---

## 11. Environment Variable Configuration

Refer to [.env.example](file:///Users/sahilprajapati/Desktop/DPL-Project/.env.example) and [frontend/.env.example](file:///Users/sahilprajapati/Desktop/DPL-Project/frontend/.env.example):

| Variable | Side | Description |
| :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | Backend | `dev` locally, `prod` on Render |
| `SPRING_DATASOURCE_URL` | Backend | JDBC PostgreSQL URL (Neon requires `?sslmode=require`) |
| `SPRING_DATASOURCE_USERNAME` | Backend | Database username |
| `SPRING_DATASOURCE_PASSWORD` | Backend | Database password |
| `JWT_SECRET` | Backend | Base64-encoded 256-bit secret (`openssl rand -base64 32`) |
| `JWT_EXPIRATION_MS` | Backend | JWT lifetime in milliseconds (default `86400000`) |
| `CORS_ALLOWED_ORIGINS` | Backend | Comma-separated allowed origins (e.g. `https://your-app.vercel.app`) |
| `SUPER_ADMIN_USERNAME` / `EMAIL` / `PASSWORD` | Backend | Optional bootstrap credentials on startup |
| `PORT` | Backend | HTTP port (injected automatically by Render; default `8080`) |
| `VITE_API_BASE_URL` | Frontend | Backend API base URL (`/api` locally, `https://<render-app>/api` on Vercel) |
| `VITE_WS_URL` | Frontend | SockJS endpoint URL (`/ws` locally, `https://<render-app>/ws` on Vercel) |

---

## 12. Cloud Deployment (Neon, Render, Vercel)

### 1. Neon PostgreSQL Setup
1. Create a Neon project and database (e.g., `cricauction_db`).
2. Copy the JDBC connection string from Neon:
   ```text
   jdbc:postgresql://<neon-host>/<db>?sslmode=require
   ```
3. Store host URL, username, and password for Render environment variables. Flyway will apply `V1`–`V7` automatically on first boot.

### 2. Render Backend Deployment
This repository includes [backend/Dockerfile](file:///Users/sahilprajapati/Desktop/DPL-Project/backend/Dockerfile) and [render.yaml](file:///Users/sahilprajapati/Desktop/DPL-Project/render.yaml):
1. Create a **New Web Service** on Render connected to this GitHub repository (or deploy using Blueprint `render.yaml`).
2. Set Root Directory to `backend` with **Docker** runtime (`./Dockerfile`).
3. Set Health Check Path to `/api/health`.
4. Configure Environment Variables on Render:
   - `SPRING_PROFILES_ACTIVE=prod`
   - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` (from Neon)
   - `JWT_SECRET` (generated via `openssl rand -base64 32`)
   - `CORS_ALLOWED_ORIGINS=https://your-vercel-domain.vercel.app`
   - Optional `SUPER_ADMIN_USERNAME`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`

### 3. Vercel Frontend Deployment
This repository includes [frontend/vercel.json](file:///Users/sahilprajapati/Desktop/DPL-Project/frontend/vercel.json) for SPA client-side routing:
1. Import the GitHub repository into Vercel and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.
3. Add Environment Variables:
   - `VITE_API_BASE_URL=https://your-render-service.onrender.com/api`
   - `VITE_WS_URL=https://your-render-service.onrender.com/ws`
4. Deploy and copy your `.vercel.app` URL back into Render's `CORS_ALLOWED_ORIGINS`.

---

## 13. Build & Testing Commands

### Frontend
```bash
cd frontend
npm ci
npm run build
```
*(Note: The frontend uses JavaScript/JSX; TypeScript is not configured in this project.)*

### Backend
```bash
cd backend
mvn clean package
```
Runs JUnit 5 tests (`JwtUtilTest`, `DplApplicationTests`) and builds `target/cricauction-1.0.0-SNAPSHOT.jar`.

---

## 14. Security Considerations

- **No Secrets Committed**: `.env`, `.env.*` (except `.env.example`), build outputs (`backend/target/`, `frontend/dist/`), and `node_modules/` are ignored in `.gitignore`.
- **Stateless JWT Auth**: Protected API endpoints require `Authorization: Bearer <token>`; `/api/admin/**` routes strictly enforce `ROLE_SUPER_ADMIN`.
- **Backend Ownership Enforcement**: Franchise owners can only nominate captains and submit/edit daily points for players owned by their own franchise.
- **Production Profile Guard**: `application-prod.yml` requires explicit `SPRING_DATASOURCE_*`, `JWT_SECRET`, and `CORS_ALLOWED_ORIGINS` environment variables with no hardcoded secret fallbacks.

---

## 15. Planned Future Improvements

The following items are **not yet implemented** and are planned for future iterations:
- Automated live IPL scorecard ingestion via external cricket data APIs.
- Native file/cloud object storage upload (S3/Cloudinary) for player and franchise avatars instead of URL inputs.
- Persistent Redis/external STOMP broker for multi-instance horizontal backend scaling.
- Comprehensive Playwright/Cypress browser E2E test suite and backend integration test containers.

---

## 16. Author & Repository

- **Author**: Sahil Prajapati
- **GitHub Repository**: [https://github.com/sahilpraja/CricAution.git](https://github.com/sahilpraja/CricAution.git)
