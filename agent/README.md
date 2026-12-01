# Windows Sync Agent

The agent watches Farm Together's save folder and uploads the original `.data` or `.bak` file to My Farm Monitor. It never edits or deletes game files. The web app parses the save and stores the resulting JSON snapshot locally under `.farm-monitor-data/`, separated by the signed-in Steam account.

## Start the app

Run the web app on the same Windows computer:

```powershell
npm run dev
```

Sign in with Steam at `http://localhost:3000` first.

## Run the agent

Open PowerShell in the project's `agent` folder. The easiest way is to let the launcher find the Steam save directory automatically:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\start-agent.ps1
```

It searches the standard Steam locations for `userdata\*\673950\remote\Farms`, asks for the `farm_monitor_session` cookie, and starts watching. If Steam is installed elsewhere, pass the directory explicitly:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\sync-agent.ps1 `
  -SaveDirectory 'C:\Program Files (x86)\Steam\userdata\YOUR_STEAM_ACCOUNT_FOLDER\673950\remote\Farms' `
  -ApiUrl 'http://localhost:3000' `
  -SessionCookie 'farm_monitor_session=PASTE_SESSION_VALUE_HERE'
```

You can also pass a different web server with `-ApiUrl 'https://your-domain.example'` or change the interval with `-IntervalSeconds 60`.

The save folder may instead be `...\673950\remote`. Use the directory that contains `farm_0.data` and its `.bak` backup. In a local development session, the cookie value can be copied from the browser's developer tools under Application/Storage → Cookies. Keep it private; it grants access to the signed-in monitor account until it expires.

The agent checks every 30 seconds by default. To change that, add `-IntervalSeconds 60`. It uploads a save when its modification time changes, preferring the newest `.data` or `.bak` file for each farm. Stop it with Ctrl+C.

## Parsed fields and limits

The current parser extracts farm level, coins, save time, crop IDs, per-tile local coordinates, growth points, and water levels. It uses the installed game's crop thresholds and applies the water, weather, and season estimate. Sprinkler acceleration is deliberately excluded and documented as a later enhancement. Snapshots are stored as local JSON; they are not yet backed by a production database.

## Install hidden auto-sync

After confirming the visible agent works, install it as a hidden Windows logon task:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\install-agent.ps1 -ApiUrl 'http://localhost:3000' -SessionCookie 'farm_monitor_session=PASTE_SESSION_VALUE_HERE' -SaveDirectory 'C:\path\to\Farms'
```

It runs without an open PowerShell window, watches modification times, and uploads after Farm Together writes a new save—normally when you exit the game. Remove it with:

```powershell
Unregister-ScheduledTask -TaskName 'MyFarmMonitor Sync Agent' -Confirm:$false
```
