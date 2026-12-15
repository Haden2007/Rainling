$ErrorActionPreference='Stop'
$localTools='G:\WorkStorage_codex\Android\LinkDeskTools'
if (!(Test-Path "$env:ANDROID_HOME\platform-tools\adb.exe")) {
  $env:ANDROID_HOME="$localTools\sdk"
}
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
if (!(Test-Path "$env:JAVA_HOME\bin\java.exe")) {
  $env:JAVA_HOME="$localTools\jdk-21.0.13.1+2"
}
$env:Path="$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
$node=Get-Command node.exe -ErrorAction SilentlyContinue
if (!$node -and (Test-Path 'G:\Apps\HarmonyOS\Studio\DevEco Studio\tools\node\node.exe')) {
  $env:Path="G:\Apps\HarmonyOS\Studio\DevEco Studio\tools\node;$env:Path"
}
if(Test-Path 'G:\WorkStorage_codex\Android'){
  $env:ANDROID_AVD_HOME='G:\WorkStorage_codex\Android\RainlingAvd'
}else{
  $env:ANDROID_AVD_HOME=Join-Path $env:LOCALAPPDATA 'Rainling\avd'
}
$adb=Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
$serial='emulator-5574'
$package='com.rainling.skypet'
$apk=Join-Path $PSScriptRoot 'build\outputs\apk\debug\RainlingAndroid-debug.apk'
