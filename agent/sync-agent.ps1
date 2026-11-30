param(
  [string]$SaveDirectory,
  [string]$ApiUrl = 'http://localhost:3000',
  [string]$SessionCookie,
  [int]$IntervalSeconds = 30
)

# Read-only agent: sends the original .data/.bak bytes to the app parser.
# The game save is never changed. The server stores only the parsed JSON snapshot.
if ([string]::IsNullOrWhiteSpace($SessionCookie)) {
  $SessionCookie = Read-Host 'Paste the complete farm_monitor_session cookie value'
}
$SessionCookie = ($SessionCookie -replace '^.*?farm_monitor_session=', '' -replace ';.*$', '').Trim()
if ([string]::IsNullOrWhiteSpace($SessionCookie)) { throw 'A non-empty farm_monitor_session cookie is required.' }
if ([string]::IsNullOrWhiteSpace($SaveDirectory)) {
  $steamRoots = @(
    'C:\Program Files (x86)\Steam',
    'C:\Program Files\Steam',
    "$env:ProgramFiles\Steam",
    "${env:ProgramFiles(x86)}\Steam"
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -Unique

  $matches = foreach ($root in $steamRoots) {
    Get-ChildItem -LiteralPath (Join-Path $root 'userdata') -Directory -ErrorAction SilentlyContinue |
      ForEach-Object {
        $candidate = Join-Path $_.FullName '673950\remote\Farms'
        if (Test-Path -LiteralPath $candidate -PathType Container) { Get-Item -LiteralPath $candidate }
      }
  }
  $SaveDirectory = ($matches | Select-Object -First 1).FullName
  if ([string]::IsNullOrWhiteSpace($SaveDirectory)) {
    throw 'Could not find Farm Together saves automatically. Pass -SaveDirectory explicitly.'
  }
  Write-Host "Detected save directory: $SaveDirectory"
}
if (!(Test-Path -LiteralPath $SaveDirectory -PathType Container)) {
  throw "Save directory not found: $SaveDirectory"
}
if ($IntervalSeconds -lt 5) {
  throw 'IntervalSeconds must be at least 5 seconds.'
}

$baseApiUrl = $ApiUrl.TrimEnd('/')
$lastSynced = @{}
Write-Host "Watching $SaveDirectory every $IntervalSeconds seconds. Press Ctrl+C to stop."

while ($true) {
  try {
    $candidates = Get-ChildItem -LiteralPath $SaveDirectory -File |
      Where-Object { $_.Extension -in '.data', '.bak' } |
      Group-Object BaseName |
      ForEach-Object { $_.Group | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1 }

    foreach ($file in $candidates) {
      $stamp = $file.LastWriteTimeUtc.Ticks
      if ($lastSynced[$file.BaseName] -eq $stamp) { continue }

      try {
        $headers = @{
          Cookie = "farm_monitor_session=$SessionCookie"
          Authorization = "Bearer $SessionCookie"
          'X-Farm-File-Name' = [Uri]::EscapeDataString($file.Name)
        }
        $result = Invoke-RestMethod `
          -Method Post `
          -Uri "$baseApiUrl/api/sync/snapshot" `
          -Headers $headers `
          -InFile $file.FullName `
          -ContentType 'application/octet-stream' `
          -TimeoutSec 120

        $lastSynced[$file.BaseName] = $stamp
        Write-Host "Synced $($file.Name): $($result.cropTiles) crop tiles at $($result.receivedAt)"
      } catch {
        Write-Warning "Could not sync $($file.Name): $($_.Exception.Message)"
      }
    }
  } catch {
    Write-Warning "Could not scan save directory: $($_.Exception.Message)"
  }

  Start-Sleep -Seconds $IntervalSeconds
}
