param([string]$Serial='127.0.0.1:5555')
$ErrorActionPreference='Stop'
$studio=Split-Path -Parent ${env:DevEco Studio}
$env:RAINLING_HDC=Join-Path $studio 'sdk\default\openharmony\toolchains\hdc.exe'
$codex=Get-Command codex.exe -ErrorAction SilentlyContinue
if ($codex) { $env:RAINLING_CODEX=$codex.Source }
else {
  $app=Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
  if (-not $app) { throw 'Codex desktop not found' }
  $env:RAINLING_CODEX=Join-Path $app.InstallLocation 'app\resources\codex.exe'
}
$node=Join-Path $studio 'tools\node\node.exe'
if ($Serial -notmatch '^(127\.0\.0\.1:\d+|[A-Za-z0-9_-]{6,64})$') {throw 'Invalid target'}
if (-not ((& $env:RAINLING_HDC list targets) -contains $Serial)) {throw "Device unavailable: $Serial"}
$running=Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like "*Rainling*tools*luna.mjs*$Serial*" }
if ($running) { Write-Output "Luna already running: $($running.ProcessId)"; return }
$label=if ($Serial.StartsWith('127.')) { 'luna' } else { 'tablet' }
$proc=Start-Process -WindowStyle Hidden -FilePath $node -WorkingDirectory $PSScriptRoot -ArgumentList @('"' + (Join-Path $PSScriptRoot 'luna.mjs') + '" ' + $Serial) -RedirectStandardOutput "$PSScriptRoot\$label.log" -RedirectStandardError "$PSScriptRoot\$label-error.log" -PassThru
Write-Output "Luna bridge PID $($proc.Id)"
