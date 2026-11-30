# My Farm Monitor

A local web dashboard and read-only Windows sync agent for Farm Together save files.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`, sign in with Steam, then run the Windows agent in `agent/` against the directory containing the game's `.data` and `.bak` saves. See [agent/README.md](agent/README.md) for the command and cookie setup.

## Data flow

The game saves are GZip-compressed text files. The agent sends the original `.data`/`.bak` bytes to `POST /api/sync/snapshot`; the server parses them and stores only a JSON snapshot in `.farm-monitor-data/`. `GET /api/sync/snapshot` returns snapshots for the currently signed-in Steam account. No game file is modified.

The parser extracts farm metadata and crop tile records, including crop catalog ID, chunk and tile coordinates, `growthPoints`, and `waterLevel`. It uses the installed game's `GrowTime` thresholds and applies a water, weather, and season estimate. Sprinkler acceleration is intentionally excluded because `FarmTile.Irrigated` is calculated at runtime from building coverage and is not inferred from the save.

## Local storage and deployment

Snapshots are stored as JSON files under `.farm-monitor-data/`, which is ignored by Git. This keeps the prototype persistent across local server restarts. For public hosting or multiple server instances, replace this local file store with a database and use a dedicated sync-token/device-link flow instead of copying a browser session cookie.

Steam OpenID identifies the account; it does not grant access to local saves. The Windows agent reads the files on the user's PC and associates the snapshot with the signed-in Steam account.
