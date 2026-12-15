param([switch]$NoWindow,[switch]$Update)
. "$PSScriptRoot\Environment.ps1"
$avd=$env:ANDROID_AVD_HOME
$emu="$env:ANDROID_HOME\emulator\emulator.exe"
if(!(Test-Path "$avd\Rainling35.ini")){
  New-Item -ItemType Directory -Path $avd -Force | Out-Null
  'no' | & "$env:ANDROID_HOME\cmdline-tools\latest\bin\avdmanager.bat" create avd -n Rainling35 -d pixel_6 -k 'system-images;android-35;default;x86_64'
  if($LASTEXITCODE){throw 'Install the API 35 AOSP x86_64 image first'}
}
$scrcpy=(Get-ChildItem "$localTools\scrcpy-verified\*\scrcpy.exe" -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
if(!$scrcpy){$scrcpy=(Get-Command scrcpy.exe -ErrorAction SilentlyContinue).Source}
if (!(& $adb devices | Select-String "^$serial\s")) {
  $opts='-avd Rainling35 -port 5574 -no-audio -no-boot-anim -gpu swiftshader_indirect -no-snapshot -memory 3072'
  if($scrcpy -or $NoWindow){$opts+=' -no-window'}
  Start-Process -FilePath $emu -WindowStyle Hidden -ArgumentList $opts -RedirectStandardOutput "$avd\start.log" -RedirectStandardError "$avd\error.log"
}
$timeout=(Get-Date).AddMinutes(4)
do {
  if((Get-Date) -gt $timeout){throw 'Emulator boot timed out'}
  Start-Sleep -Seconds 1
  $online=(& $adb devices | Select-String "^$serial\s+device")
}until($online -and ((& $adb -s $serial shell getprop sys.boot_completed) -eq '1'))
if ((& $adb -s $serial emu avd name | Select-Object -First 1) -ne 'Rainling35'){throw 'Port 5574 belongs to a different emulator'}
if($Update -or !(& $adb -s $serial shell pm path $package)){
  if(!(Test-Path $apk)){& "$PSScriptRoot\Build.ps1"}
  & $adb -s $serial install -r $apk
  if($LASTEXITCODE){throw 'APK install failed'}
}
& $adb -s $serial shell appops set $package SYSTEM_ALERT_WINDOW allow
& $adb -s $serial shell pm grant $package android.permission.POST_NOTIFICATIONS
$node=(Get-Command node.exe -ErrorAction SilentlyContinue).Source
$env:RAINLING_CODEX=(Get-Command codex.exe -ErrorAction SilentlyContinue).Source
$active=Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {$_.CommandLine -like "*luna-android.mjs*$serial*"}
if ($node -and $env:RAINLING_CODEX -and !$active){
  Start-Process -FilePath $node -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -ArgumentList "luna-android.mjs $serial" -RedirectStandardOutput "$avd\bridge.log" -RedirectStandardError "$avd\bridge.err"
}
& $adb -s $serial shell am start -W -n "$package/.Main"
if($LASTEXITCODE){throw 'Launch failed'}
if (!$NoWindow -and $scrcpy){& $scrcpy -s $serial --no-audio --max-size=1500 --window-title=Rainling35}
