. "$PSScriptRoot\Environment.ps1"
Push-Location $PSScriptRoot
try {
  if(Test-Path '../entry/src/main/ets/core/Readers.ts'){
    node sync.mjs
    if($LASTEXITCODE){throw 'Could not sync shared assets'}
  }
  if(Get-Command node.exe -ErrorAction SilentlyContinue){
    node check.mjs
    if($LASTEXITCODE){throw 'Shared logic checks failed'}
  }
  & .\gradlew.bat assembleDebug @args
  if($LASTEXITCODE){throw 'Gradle failed'}
  $signer=Get-ChildItem "$env:ANDROID_HOME\build-tools\*\apksigner.bat" | Sort-Object FullName -Descending | Select-Object -First 1
  & $signer.FullName verify --verbose $apk
  if($LASTEXITCODE){throw 'Signature check failed'}
  Get-FileHash -LiteralPath $apk
} finally {Pop-Location}
