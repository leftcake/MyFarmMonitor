param(
  [string]$ApiUrl = 'http://localhost:3000',
  [int]$IntervalSeconds = 30
)

$ErrorActionPreference = 'Stop'
$agent = Join-Path $PSScriptRoot 'sync-agent.ps1'
if (!(Test-Path -LiteralPath $agent)) { throw "Agent script not found: $agent" }

Write-Host 'My Farm Monitor - Farm Together Windows Agent'
Write-Host 'This agent only reads .data/.bak files and never changes game saves.'
Write-Host ''
Write-Host "Web app: $ApiUrl"
Write-Host 'Sign in to the web app first, then paste its farm_monitor_session cookie when prompted.'
Write-Host ''

& $agent -ApiUrl $ApiUrl -IntervalSeconds $IntervalSeconds
