# Windows Sync Agent (development skeleton)

The agent is intentionally read-only. It watches the Farm Together save directory, uploads JSON snapshots, and reports `.data`/`.bak` files as awaiting parser implementation.

## First-time setup

1. Sign in to My Farm Monitor with Steam.
2. Copy the authenticated session cookie from the browser only for local development.
3. Run PowerShell:

```powershell
.\sync-agent.ps1 -SaveDirectory "C:\path\to\Steam\userdata\...\673950\remote\farms" -ApiUrl "http://localhost:3000" -SessionCookie "farm_monitor_session=..."
```

The production agent should use a device-link flow instead of asking users to copy cookies. It should also use a database-backed sync token and the verified Steam identity.
