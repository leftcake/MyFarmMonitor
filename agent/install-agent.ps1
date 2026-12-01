param(
  [Parameter(Mandatory=$true)][string]$ApiUrl,
  [Parameter(Mandatory=$true)][string]$SessionCookie,
  [string]$SaveDirectory,
  [int]$IntervalSeconds = 30
)
$ErrorActionPreference = 'Stop'
$agent = Join-Path $PSScriptRoot 'sync-agent.ps1'
if (!(Test-Path -LiteralPath $agent)) { throw "Agent script not found: $agent" }
$args = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$agent`" -ApiUrl `"$ApiUrl`" -SessionCookie `"$SessionCookie`" -IntervalSeconds $IntervalSeconds"
if ($SaveDirectory) { $args += " -SaveDirectory `"$SaveDirectory`"" }
$taskName = 'MyFarmMonitor Sync Agent'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $args
$trigger = New-ScheduledTaskTrigger -AtLogOn
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Days 3650)
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Description 'Read-only Farm Together save synchronizer for My Farm Monitor' -Force | Out-Null
Write-Host "Installed '$taskName'. It runs hidden at Windows logon and syncs after save-file changes."
Write-Host "Remove it with: Unregister-ScheduledTask -TaskName 'MyFarmMonitor Sync Agent' -Confirm:`$false"
