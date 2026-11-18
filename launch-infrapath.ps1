# InfraPath Pro — Windows Standalone Desktop Launcher
$ErrorActionPreference = "SilentlyContinue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$url = "http://127.0.0.1:4173"

# Start local Python server if port 4173 is not already listening
$listening = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
  Start-Process -FilePath "python" -ArgumentList "-u", "`"$root\server.py`"" -WorkingDirectory $root -WindowStyle Hidden
  Start-Sleep -Milliseconds 900
}

# Prefer Microsoft Edge or Google Chrome in standalone desktop App Mode
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "${env:ProgramFiles}\Microsoft\Edge\Application\msedge.exe" }
$chrome = "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe"
if (-not (Test-Path $chrome)) { $chrome = "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe" }

if (Test-Path $edge) {
  Start-Process $edge -ArgumentList "--app=$url"
} elseif (Test-Path $chrome) {
  Start-Process $chrome -ArgumentList "--app=$url"
} else {
  Start-Process $url
}
