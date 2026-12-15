param([switch]$EmbedWater,[switch]$Offline)
. "$PSScriptRoot\Environment.ps1"
Push-Location $PSScriptRoot
try {
  $options=@('assemblePersonal','-PmascotsOnly')
  if($EmbedWater){$options+='-PembedWater'}
  if($Offline){$options+='--offline'}
  & .\gradlew.bat @options
  if ($LASTEXITCODE) {throw 'Duo APK build or verification failed'}
  Get-FileHash -LiteralPath '../dist/Android/Private/Rainling-Duo-Private.apk'
} finally {
  Pop-Location
}
