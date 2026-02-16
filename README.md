# RightNow Denmark

**Adaptive 2-hour micro-itinerary generator for Copenhagen travelers.**

RightNow Denmark generates a personalized, walking-friendly plan of 3-5 stops in Copenhagen based on your neighborhood, current weather, time of day, and preferred vibe. No more decision paralysis - just tap "Create my 2-hour plan" and go.

## MVP Feature: "Right-Now Plan"

- Pick a Copenhagen neighborhood (Center, Norrebro, Vesterbro, Osterbro, Frederiksberg)
- Choose your vibe: Relaxed, Explore, or Food-first
- Set your max walking budget: 15, 30, or 45 minutes total
- Get an instant timeline of 3-5 stops with reasons, walk times, and a weather snapshot
- Regenerate for a different selection; sign in to save plans

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Angular Frontend                   │
│  (Landing → Plan Form → Results)                     │
│  Firebase Auth (Google + Email/Password)              │
├──────────────────────┬───────────────────────────────┤
│        HTTP          │         Firebase SDK           │
│     (API calls)      │     (Auth only, client)        │
└──────────┬───────────┴───────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────┐
│              Express API (Node.js + TS)               │
│                                                      │
│  GET  /api/health       → Health check                │
│  GET  /api/weather      → OpenWeatherMap proxy        │
│  POST /api/plan         → Deterministic planner       │
│  POST /api/plan/save    → Save to Firestore (auth)    │
│                                                      │
│  Plan Algorithm:                                     │
│  1. Filter places by neighborhood + open hours        │
│  2. Apply weather rules (rain → indoor preference)    │
│  3. Score by vibe + popularity + weather fit           │
│  4. Ensure category mix (food + cultural + optional)  │
│  5. Order by nearest-neighbor walking heuristic        │
│  6. Build timeline with walk estimates (5 km/h)       │
├──────────────────────────────────────────────────────┤
│              Firebase (Firestore + Auth)               │
│                                                      │
│  Collections:                                        │
│  - places: 27 seeded Copenhagen locations             │
│  - plans: saved user itineraries                     │
└──────────────────────────────────────────────────────┘
```

### Data Flow

1. User fills plan form (neighborhood, vibe, walking budget)
2. Frontend POSTs to `/api/plan` with form data + current time
3. Backend fetches weather from OpenWeatherMap (cached 10 min)
4. Backend loads places from Firestore (falls back to local dataset)
5. Planner algorithm filters, scores, selects, orders, and builds timeline
6. Response includes stops with "why now" explanations + weather snapshot
7. User can regenerate (same inputs, different random seed) or save (requires auth)

## Project Structure

```
whats-next/
├── apps/
│   ├── api/                  # Express backend (TypeScript)
│   │   ├── src/
│   │   │   ├── data/         # Local places dataset (fallback)
│   │   │   ├── middleware/    # Auth middleware
│   │   │   ├── routes/       # Express route handlers
│   │   │   ├── services/     # Planner, weather, Firebase services
│   │   │   ├── types/        # Shared TypeScript types
│   │   │   ├── utils/        # ID generation
│   │   │   ├── __tests__/    # Jest unit tests
│   │   │   └── index.ts      # App entry point
│   │   └── package.json
│   └── web/                  # Angular frontend
│       └── src/
│           ├── app/
│           │   ├── components/  # Navbar, auth dialog
│           │   ├── models/      # TypeScript interfaces
│           │   ├── pages/       # Landing, plan form, results
│           │   └── services/    # API, auth, plan state
│           └── environments/
├── firebase/                 # Firestore rules, indexes
├── scripts/                  # Seed script
├── firebase.json             # Emulator + hosting config
└── package.json              # Root scripts
```

## Local Setup

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm 10+
- Firebase CLI: `npm install -g firebase-tools`

### 1. Install dependencies

```bash
npm install
cd apps/api && npm install && cd ../..
cd apps/web && npm install && cd ../..
```

### 2. Configure environment

```bash
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env`:
- `OPENWEATHER_API_KEY`: Get a free key from [openweathermap.org](https://openweathermap.org/api). Leave as-is to use fallback weather data.
- `USE_FIREBASE_EMULATOR=true`: Uses local emulators (no Firebase project needed for dev)

### 3. Start Firebase emulators + seed data

```bash
# Start emulators (in one terminal)
npm run dev:emulators

# Seed places (in another terminal, while emulators run)
npm run seed
```

### 4. Start development servers

```bash
# Start API + Angular in parallel
npm run dev

# Or individually:
npm run dev:api   # http://localhost:3000
npm run dev:web   # http://localhost:4200
```

### 5. Run tests

```bash
npm run test        # API unit tests (Jest)
npm run test:web    # Angular component tests (Karma)
```

## Deployment

### Firebase Hosting (Angular) + Cloud Functions (API)

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)

2. Update `.firebaserc` with your project ID

3. Set production environment variables:
   ```bash
   firebase functions:config:set weather.api_key="YOUR_OPENWEATHER_KEY"
   ```

4. Update `apps/web/src/environments/environment.prod.ts` with your Firebase config

5. Build and deploy:
   ```bash
   npm run build
   firebase deploy
   ```

This deploys:
- Angular app to Firebase Hosting
- Express API as a Cloud Function
- Firestore rules and indexes

## API Documentation

### GET /api/health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "service": "rightnow-api",
  "timestamp": "2026-02-16T12:00:00.000Z"
}
```

### GET /api/weather

Returns current Copenhagen weather.

**Response:**
```json
{
  "temp": 8,
  "feelsLike": 5,
  "description": "partly cloudy",
  "icon": "02d",
  "windSpeed": 4,
  "isRainy": false,
  "isWindy": false,
  "humidity": 70,
  "fetchedAt": "2026-02-16T12:00:00.000Z"
}
```

### POST /api/plan

Generates a 2-hour micro-itinerary.

**Request:**
```json
{
  "neighborhood": "Copenhagen Center",
  "vibe": "Explore",
  "walkingBudget": 30,
  "startTime": "10:00"
}
```

| Field | Type | Values |
|---|---|---|
| neighborhood | string | "Copenhagen Center", "Norrebro", "Vesterbro", "Osterbro", "Frederiksberg" |
| vibe | string | "Relaxed", "Explore", "Food-first" |
| walkingBudget | number | 15, 30, 45 (minutes) |
| startTime | string | "HH:mm" format |

**Response:**
```json
{
  "id": "abc-123",
  "createdAt": "2026-02-16T10:00:00.000Z",
  "inputs": { ... },
  "weatherSnapshot": { ... },
  "stops": [
    {
      "place": {
        "id": "xyz",
        "name": "Cafe Norden",
        "neighborhood": "Copenhagen Center",
        "category": "cafe",
        "indoorOutdoor": "both",
        "typicalDurationMin": 30,
        "description": "Iconic cafe on Stroget..."
      },
      "arriveTime": "10:00",
      "departTime": "10:30",
      "durationMin": 30,
      "whyNow": "Morning is prime time for coffee and fresh pastries.",
      "walkToNextMin": 5
    }
  ],
  "totalWalkMin": 15,
  "totalActivityMin": 110,
  "confidenceScore": 0.9,
  "summary": "Your explore 2-hour plan in Copenhagen Center: ..."
}
```

### POST /api/plan/save

Save a plan to Firestore. Requires `Authorization: Bearer <firebase-id-token>` header.

**Request:** Full plan response body.

**Response:**
```json
{
  "id": "firestore-doc-id",
  "message": "Plan saved successfully"
}
```

## Key Design Decisions

### Why a deterministic planner (not LLM)?
- Predictable, testable, fast (<50ms generation)
- No API costs or latency for core functionality
- LLM can be added later just for "why now" explanations
- Users get consistent results; randomization is controlled for "Regenerate"

### Why a Firestore dataset (not Google Places API)?
- Zero API cost for MVP; no rate limits
- Full control over data quality, opening hours, and tags
- Places are curated and known-good for the target audience
- Easy to extend: just add more documents to the collection

### Why no external maps API?
- Walking distances are estimated using haversine formula at 5 km/h
- Good enough for 2-hour plans within a single neighborhood
- Avoids Google Maps billing complexity for MVP
- Can be upgraded to Mapbox or Google Directions later

### Why Firebase?
- Auth + Firestore + Hosting in one platform
- Emulator suite for local development
- Generous free tier for MVP validation
- Cloud Functions for easy API deployment

## Seed Dataset

27 places across 5 Copenhagen neighborhoods:

| Neighborhood | Places | Categories |
|---|---|---|
| Copenhagen Center | 7 | Cafe, museum, canal walk, viewpoint, design shop, restaurant |
| Norrebro | 5 | Park, cafe, design shop, bakery |
| Vesterbro | 5 | Bar, restaurant, walk, cafe, gallery |
| Osterbro | 5 | Park, cafe, viewpoint, bakery, canal walk |
| Frederiksberg | 5 | Park, cafe, museum, bakery, design shop |

## Future Roadmap

- **GPS location**: Auto-detect neighborhood from device GPS
- **More Danish cities**: Aarhus, Odense, Aalborg
- **Real-time reroute**: "Skip this stop" recalculates remaining itinerary
- **Crowd signals**: "Less busy right now" using Google Popular Times
- **LLM explanations**: AI-generated "why now" narratives
- **Social sharing**: Share itinerary link with friends
- **Offline mode**: Cache plan for areas with poor connectivity
- **Multi-language**: Danish, German, Japanese (top tourist demographics)
- **Saved favorites**: "I loved this cafe" feeds future recommendations
- **Time-of-year awareness**: Seasonal events, winter hygge mode, summer outdoor priority
