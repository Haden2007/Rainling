param([switch]$EmbedWater,[switch]$Offline,[switch]$PublicOnly,[switch]$Pixel)
. "$PSScriptRoot\Environment.ps1"
Push-Location $PSScriptRoot
try {
  $options=@('assembleRelease','-PmascotsOnly')
  if($Pixel){$options+='-PasukaPixel'}
  $edition=if($Pixel){'Pixel'}else{'Duo'}
  if($PublicOnly){$options+='-PpublicOnly'}
  if($EmbedWater){$options+='-PembedWater'}
  if($Offline){$options+='--offline'}
  & .\gradlew.bat @options
  if ($LASTEXITCODE) {throw 'Duo APK build or verification failed'}
  Get-FileHash -LiteralPath "../dist/Android/Rainling-$edition.apk"
  if(!$PublicOnly){Get-FileHash -LiteralPath "../dist/Android/Private/Rainling-$edition-Private.apk"}
} finally {
  Pop-Location
}
