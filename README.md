# My Farm Monitor

A polished frontend prototype for monitoring a Farm Together farm. It currently runs entirely on realistic demo data and is structured so a future save-file parser can replace the provider layer without changing the UI.

## Run locally

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Architecture

- `app/page.tsx` — dashboard shell and interaction prototype.
- `app/globals.css` — responsive visual system, farm palette, cards, map-inspired hero, and dark mode.
- Demo data is kept as typed, replaceable constants in the client layer for now.
- Future providers should expose `Farm`, `Player`, `CropBatch`, `FarmTile`, `Resource`, `HarvestEvent`, `ImportRecord`, and `SyncStatus` interfaces, then feed the same view models.

## Future data integration

The planned provider boundary is `MockDataProvider` → `JsonDataProvider` → `SaveFileDataProvider` (placeholder). JSON import can be added without implying that binary `.data` or `.bak` files are decoded; those should remain visibly marked as awaiting parser implementation. The eventual Windows agent should read save files only and never modify game data.

## Farm Together save format notes

The supplied `farm_0.data` and `farm_0.bak` samples are identical GZip files. After decompression they contain a text-based object format beginning with `Version:177`, including `Money`, `Experience`, `Resources`, `Buildings`, and catalog IDs such as `CropLettuce` and `TreeAppleTree`. The first parser endpoint is available at `POST /api/import/save` and extracts these metadata fields without modifying the source file. Crop timers and complete tile mapping still require further field-by-field validation against more saves.

## Steam login setup

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_APP_URL` to the exact browser URL, such as `http://localhost:3000`.
3. Set a long random `SESSION_SECRET`.
4. Start the app and open `/api/auth/steam` to begin Steam OpenID login.

The callback verifies the OpenID response with Steam and creates a signed, HttpOnly session cookie. This identifies the Steam user only; it does not read Farm Together saves. Save synchronization requires a separate read-only Windows agent and parser, which will upload parsed snapshots associated with the verified SteamID.

Before public deployment, add database-backed sessions, CSRF/state protection, Steam profile lookup on the server, farm access queries, rate limiting, and the Windows sync agent.

## Verification

`npm run build` passes successfully with Next.js static generation.
Monitor Farm Together Plant
