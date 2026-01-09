# Location logging server (MongoDB)

This server matches the iOS app in `ItayBenben/AutomatorLocationCompanion`:

- Endpoint: `POST /location`
- Header: `Authorization: Bearer <google_id_token>` (optional/required depending on config)
- Body:

```json
{
  "latitude": 37.3317,
  "longitude": -122.0301,
  "horizontalAccuracy": 8.2,
  "altitude": 12.3,
  "speed": 0.0,
  "course": 0.0,
  "timestampISO8601": "2026-01-09T12:34:56Z",
  "deviceId": "A1B2C3..."
}
```

## Run with Docker (recommended)

From repo root:

```bash
docker compose up --build
```

Health check:

```bash
curl http://localhost:8787/health
```

## Run locally (Node)

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

## Auth / Google ID token verification

The iOS app sends a Google ID token in `Authorization: Bearer ...`.

Config:

- `AUTH_MODE=off`: do not require/verify auth header
- `AUTH_MODE=optional` (default): verify if possible, but accept missing/invalid tokens (still logs locations)
- `AUTH_MODE=required`: require a valid Google ID token

If you want verification, set:

- `GOOGLE_CLIENT_ID=<your iOS oauth client id>`

## Where data goes

Each POST becomes a document in MongoDB collection `locations` with:

- the raw iOS fields
- `timestamp` (parsed `Date` from `timestampISO8601`)
- optional `auth` fields (`sub`, `email`, ...)

