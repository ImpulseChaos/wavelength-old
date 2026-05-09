# Wavelength — Architecture Reference

## What this app does
Music intelligence platform with 4 features: Vibe Search, Now Playing, Six Degrees, Time Machine.
All features connect through a shared selected track/artist stored in Zustand.

## Monorepo layout
- `apps/web` — Vite + React + TypeScript frontend (port 3000)
- `apps/api` — Express + TypeScript backend (port 4000)
- Root `tsconfig.base.json` extended by both apps

## Key patterns
- D3 for math only, React renders SVG — never `d3.select()` on the DOM
- All Spotify tokens stay server-side — frontend never sees them
- React Query handles all data fetching with appropriate `staleTime` per feature
- Zustand stores: `playerStore` (track/playback), `artistStore` (selected/graph artist), `uiStore` (active tab + time machine year)

## Type source of truth
`apps/web/src/types/spotify.ts` — all Spotify shapes live here, never redefine inline

## API base URL
Frontend calls backend at `VITE_API_URL` (proxied via Vite dev server `/api` → `localhost:4000`).
Frontend never calls Spotify directly except the Web Playback SDK.

## Rate limiting
Spotify 429s are handled in the backend with exponential backoff in `services/spotify.ts`.
Redis tracks per-user request counts — check `lib/redis.ts` before adding new Spotify calls.

## Redis key patterns
```
spotify:token:{userId}     → { access_token, refresh_token, expires_at }
spotify:player:{userId}    → cached player state (TTL: 3s)
graph:artist:{artistId}    → cached related artists JSON (TTL: 7 days)
session:{sessionId}        → userId (TTL: 30 days)
ratelimit:spotify:{userId} → request count (TTL: 1 minute window)
```

## Build order (features)
1. Monorepo setup ✓
2. Database + Redis (Prisma schema, seed)
3. Spotify OAuth (backend auth routes, token refresh, session)
4. Now Playing (proves auth end-to-end)
5. Vibe Search (adds Claude API)
6. Time Machine (DB reads + playlist write)
7. Six Degrees (D3 force graph, most complex)
8. Polish (Framer Motion, cross-feature navigation, mobile)
