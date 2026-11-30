param(
  [Parameter(Mandatory=$true)][string]$SaveDirectory,
  [Parameter(Mandatory=$true)][string]$ApiUrl,
  [Parameter(Mandatory=$true)][string]$SessionCookie,
  [int]$IntervalSeconds = 30
)

# Read-only development agent. It uploads JSON snapshots and reports unsupported
# Farm Together binary saves without modifying the original files.
if (!(Test-Path -LiteralPath $SaveDirectory)) { throw "Save directory not found: $SaveDirectory" }
Write-Host "Watching $SaveDirectory every $IntervalSeconds seconds. Press Ctrl+C to stop."
$last = @{}
while ($true) {
  Get-ChildItem -LiteralPath $SaveDirectory -File | ForEach-Object {
    $file = $_
    if ($file.Extension -in '.data','.bak') { Write-Host "Awaiting parser: $($file.Name)"; return }
    if ($file.Extension -ne '.json') { return }
    $stamp = $file.LastWriteTimeUtc.Ticks
    if ($last[$file.FullName] -eq $stamp) { return }
    try {
      $payload = Get-Content -LiteralPath $file.FullName -Raw | ConvertFrom-Json
      $body = @{ farmId = if ($payload.farmId) { $payload.farmId } else { [IO.Path]::GetFileNameWithoutExtension($file.Name) }; sourceFile = $file.Name; data = $payload } | ConvertTo-Json -Depth 20
      Invoke-RestMethod -Method Post -Uri "$ApiUrl/api/sync/snapshot" -Headers @{ Cookie = $SessionCookie } -ContentType 'application/json' -Body $body | Out-Null
      $last[$file.FullName] = $stamp; Write-Host "Synced $($file.Name) at $(Get-Date)"
    } catch { Write-Warning "Could not sync $($file.Name): $($_.Exception.Message)" }
  }
  Start-Sleep -Seconds $IntervalSeconds
}
