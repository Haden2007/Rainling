param([string]$Serial='127.0.0.1:5555')
$ErrorActionPreference='Stop'
if ($Serial -notmatch '^(127\.0\.0\.1:\d+|[A-Za-z0-9_-]{6,64})$') {throw 'Specify a local emulator or USB target'}
$studio=Split-Path -Parent ${env:DevEco Studio}
$env:RAINLING_HDC=Join-Path $studio 'sdk\default\openharmony\toolchains\hdc.exe'
if (!$Serial.StartsWith('127.') -and !((& $env:RAINLING_HDC list targets -v) -match ("^" + [regex]::Escape($Serial) + "\s+USB\s+Connected\b"))) {throw 'USB target not connected'}
$node=Join-Path $studio 'tools\node\node.exe'
$scriptPath=Join-Path $PSScriptRoot 'desktop.mjs'
$running=Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like "*$scriptPath*$Serial*" }
if ($running) { Write-Output "Desktop helper already running"; return }
$proc=Start-Process -WindowStyle Hidden -FilePath $node -WorkingDirectory $PSScriptRoot -ArgumentList @('"' + $scriptPath + '" ' + $Serial) -PassThru
Write-Output "Desktop helper PID $($proc.Id)"
