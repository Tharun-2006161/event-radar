# Evently — Hyperlocal Event Discovery

> A full-stack, production-ready mobile application for discovering nearby events with AI-powered personalization.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Mobile** | React Native, Expo SDK 52, Expo Router v4, TypeScript |
| **UI** | NativeWind (Tailwind CSS), FlashList |
| **State** | Zustand, React Query (TanStack) |
| **Backend** | Node.js, Express.js, TypeScript |
| **Search** | Typesense 27.1 (Full-text + Geo search) |
| **Database** | SQLite (better-sqlite3) |
| **DevOps** | Docker, Docker Compose |
| **Data** | Ticketmaster Discovery API |

---

## Features

- **Nearby Events** — GPS-based discovery with radius filters (1–50km)
- **Full-Text Search** — Typo-tolerant, fuzzy matching via Typesense
- **Personalized Feed** — Time-decay recommendation engine (7-day half-life)
- **Signal Tracking** — View, save, click behavior tracking with dwell time
- **Infinite Scroll** — Paginated feeds with FlashList
- **Save Events** — Bookmark events for later
- **Category Filters** — Music, Sports, Arts, Film, Comedy, Family
- **Dark Mode UI** — Premium glassmorphism design

---

## Project Structure

```
root/
├── backend/
│   ├── src/
│   │   ├── config/index.ts
│   │   ├── controllers/
│   │   │   ├── eventsController.ts
│   │   │   └── signalsController.ts
│   │   ├── database/
│   │   │   ├── init.ts
│   │   │   └── signalRepository.ts
│   │   ├── routes/
│   │   │   ├── events.ts
│   │   │   └── signals.ts
│   │   ├── services/
│   │   │   ├── typesenseService.ts
│   │   │   └── personalizationService.ts
│   │   └── server.ts
│   ├── Dockerfile
│   └── package.json
│
├── mobile/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx
│   │   │   ├── nearby.tsx
│   │   │   └── foryou.tsx
│   │   └── event/[id].tsx
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── store/
│   └── types/
│
├── scripts/seed.ts
├── docs/personalization_writeup.md
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Ticketmaster API key ([Get one here](https://developer.ticketmaster.com/))
- Expo CLI (`npm install -g expo-cli`)

### 1. Clone & Configure

```bash
cp .env.example .env
# Edit .env and add your TICKETMASTER_API_KEY
```

### 2. Start Infrastructure (Docker)

```bash
docker compose up --build
```

This starts:
- **API** on `http://localhost:8000`
- **Typesense** on `http://localhost:8108`

### 3. Seed Data

```bash
cd scripts
npm install
npm run seed
```

Fetches 200+ events from Ticketmaster and indexes them into Typesense.

### 4. Start Mobile App

```bash
cd mobile
npm install
npm run dev
```

Scan the QR code with Expo Go on your phone.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/events/nearby?lat=&lon=&radius=` | Geo-sorted nearby events |
| `GET` | `/api/events/search?q=&category=` | Full-text search with typo tolerance |
| `GET` | `/api/events/foryou?userId=` | Personalized recommendations |
| `GET` | `/api/events/:id` | Event details |
| `POST` | `/api/signals` | Record user behavior signal |
| `GET` | `/health` | Health check |

### Signal Payload

```json
{
  "userId": "user_abc123",
  "eventId": "ev_xyz",
  "action": "view",
  "metadata": {
    "category": "Music",
    "dwellTimeSeconds": 12
  }
}
```

---

## Personalization Engine

The recommendation engine uses **content-based filtering** with exponential time decay:

```
weight = exp(-0.0041 × hoursSinceSignal)
```

- Half-life: **7 days** (signals lose 50% weight weekly)
- Action weights: view (1.0), click (2.0), save (3.0)
- Dwell time bonus: logarithmic scaling for engaged views

See [docs/personalization_writeup.md](docs/personalization_writeup.md) for the full technical writeup.

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | API server port | `8000` |
| `TYPESENSE_HOST` | Typesense hostname | `localhost` |
| `TYPESENSE_PORT` | Typesense port | `8108` |
| `TYPESENSE_PROTOCOL` | Protocol (http/https) | `http` |
| `TYPESENSE_API_KEY` | Typesense API key | `evently_typesense_key` |
| `DATABASE_URL` | SQLite database path | `./data/evently.db` |
| `TICKETMASTER_API_KEY` | Ticketmaster API key | — |
| `EXPO_PUBLIC_API_URL` | Backend URL for mobile | `http://localhost:8000` |

---

## Commands Reference

```bash
# Infrastructure
docker compose up --build       # Start API + Typesense
docker compose down             # Stop all services

# Seeding
cd scripts && npm run seed      # Fetch & index events

# Backend (local dev)
cd backend && npm install
npm run dev                     # Start with hot reload

# Mobile
cd mobile && npm install
npm run dev                     # Start Expo dev server
```

---

## License

MIT
