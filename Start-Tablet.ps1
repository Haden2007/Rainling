param([string]$Serial='', [switch]$Update)
$ErrorActionPreference='Stop'
$studio=Split-Path -Parent ${env:DevEco Studio}
$hdc=Join-Path $studio 'sdk\default\openharmony\toolchains\hdc.exe'
$available=@(& $hdc list targets -v | ForEach-Object {
  if ($_ -match '^([A-Za-z0-9_-]{6,64})\s+USB\s+Connected\s+') { $Matches[1] }
})
if (!$Serial -and $available.Count -eq 1) { $Serial=$available[0] }
if (!$Serial -or $Serial -notin $available) { throw 'Connect one authorized USB tablet or pass -Serial.' }
$bundle='com.rainling.skypet'
if ((& $hdc -t $Serial shell echo ready) -notcontains 'ready') {
  throw 'USB debugging is not ready. Unlock the tablet and reconnect the USB cable.'
}
if ($Update) {
  $file=Join-Path $PSScriptRoot 'dist\Rainling-1.2.0-tablet-signed.hap'
  if (!(Test-Path -LiteralPath $file)) {
    $file=Join-Path $PSScriptRoot 'entry\build\default\outputs\default\entry-default-signed.hap'
  }
  if (!(Test-Path -LiteralPath $file)) {throw 'Build the signed debug version first.'}
  $installed=& $hdc -t $Serial install -r $file
  if (!($installed -match 'install bundle successfully')) { throw "Install failed. $installed" }
  Write-Output 'Installed updated Rainling debug build.'
}
if (!((& $hdc -t $Serial shell bm dump -n $bundle) -match 'com\.rainling\.skypet')) {
  throw 'Install the signed debug build from DevEco Studio on this tablet first. Check USB debugging authorization.'
}
& "$PSScriptRoot\tools\Start-Luna.ps1" -Serial $Serial
Start-Sleep -Seconds 4
$result=& $hdc -t $Serial shell aa start -b $bundle -a EntryAbility
if (!($result -match 'start ability successfully')) { throw "Unable to start $bundle. $result" }
Write-Output "Rainling started on the USB tablet. Select Luna in chat settings if needed."
