param([string]$Serial='')
$ErrorActionPreference='Stop'
$studio=Split-Path -Parent ${env:DevEco Studio}
$hdc=Join-Path $studio 'sdk\default\openharmony\toolchains\hdc.exe'
$phones=@(& $hdc list targets -v | ForEach-Object {
  if($_ -match '^([A-Za-z0-9_-]{6,64})\s+USB\s+Connected\b'){
    $id=$Matches[1]
    if(((& $hdc -t $id shell param get const.product.devicetype) -join '').Trim() -eq 'phone'){ $id }
  }
})
if(!$Serial -and $phones.Count -eq 1){$Serial=$phones[0]}
if(!$Serial -or $Serial -notin $phones){throw 'Connect one authorized USB phone or specify -Serial.'}
& "$PSScriptRoot\tools\Start-Desktop.ps1" -Serial $Serial
