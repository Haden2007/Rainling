param([string]$Serial = '127.0.0.1:5555')
$ErrorActionPreference='Stop'
$studio=Split-Path -Parent ${env:DevEco Studio}
$env:Path="$studio\tools\node;$env:Path"
$env:DEVECO_STUDIO_HOME=$studio
$env:DEVECO_SDK_HOME=Join-Path $studio 'sdk'
$hdc=Join-Path $studio 'sdk\default\openharmony\toolchains\hdc.exe'
$hap=Join-Path $PSScriptRoot 'entry\build\default\outputs\default\entry-default-unsigned.hap'
if ($Serial -notmatch '^127\.0\.0\.1:\d+$') {throw 'Use a local emulator only'}
if (-not ((& $hdc list targets) -contains $Serial)) {
  & 'G:\Apps\HarmonyOS\devecocli.cmd' emulator start 'Mate 90 Pro'
  $limit=(Get-Date).AddMinutes(5)
  while (-not ((& $hdc list targets) -contains $Serial)) {
    if((Get-Date) -gt $limit){ throw "Emulator unavailable: $Serial" }
    Start-Sleep -Seconds 3
  }
}
if (-not (Test-Path -LiteralPath $hap)) { & "$PSScriptRoot\build.ps1" }
if (-not ((& $hdc -t $Serial shell bm dump -n com.rainling.skypet) -match 'com.rainling.skypet')) {
  & $hdc -t $Serial install -r $hap
}
& "$PSScriptRoot\tools\Start-Desktop.ps1" -Serial $Serial
& "$PSScriptRoot\tools\Start-Luna.ps1" -Serial $Serial
Start-Sleep -Seconds 4
& $hdc -t $Serial shell aa start -b com.rainling.skypet -a EntryAbility
