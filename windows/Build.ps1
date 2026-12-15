param([switch]$Zip,[switch]$TestMode)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$version="45.7.0"
$archive="electron-v$version-win32-x64.zip"
$hash='911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82'
$root=Join-Path (Split-Path $PSScriptRoot) "dist\Windows"
if($TestMode){$root=Join-Path $root "QA"}
$dest=Join-Path $root "Rainling"
$bundle=Join-Path $dest 'resources\app'
New-Item -Path '.cache',$root -ItemType Directory -Force | Out-Null
if(!(Test-Path ".cache\$archive")) {
    curl.exe -fLsS --retry 2 "https://github.com/electron/electron/releases/download/v$version/$archive" -o ".cache\$archive"
}
if ((Get-FileHash ".cache\$archive").Hash -ne $hash){throw "Runtime verification failed"}
if(!(Test-Path "$dest\Rainling.exe") -or (Get-Content "$dest\version" -Raw).Trim().TrimStart('v') -ne $version){
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    tar.exe -xf ".cache\$archive" -C $dest
    if($LASTEXITCODE){throw "Runtime extraction failed"}
    Move-Item -LiteralPath "$dest\electron.exe" -Destination "$dest\Rainling.exe" -Force
    Remove-Item -LiteralPath "$dest\resources\default_app.asar" -ErrorAction SilentlyContinue
}
New-Item -ItemType Directory -Force -Path $bundle | Out-Null
if($TestMode -and $Zip){throw 'Never package the test harness'}
if(Test-Path -LiteralPath "$bundle\qa.cjs"){Remove-Item -LiteralPath "$bundle\qa.cjs"}
if($TestMode){Copy-Item -LiteralPath 'qa.cjs' -Destination $bundle}
foreach($file in Get-ChildItem app -File){
    if($file.Extension -in '.js','.cjs'){node --check $file.FullName; if($LASTEXITCODE){throw $file.Name}}
    Copy-Item -LiteralPath $file.FullName -Destination $bundle -Force
}
$media='../entry/src/main/resources/base/media'
foreach($i in 0..11){Copy-Item "$media/bones_$i.png","$media/guest_$i.webp" $bundle -Force}
Copy-Item "$media/faces21.png","$media/suit_0.png","$media/suit_1.png","$media/suit_2.png" $bundle -Force
Copy-Item '../android/artwork/frost.png' "$bundle/frost.png" -Force
Add-Type -AssemblyName System.Drawing
$image=[System.Drawing.Image]::FromFile("$bundle\frost.png")
$bmp=[System.Drawing.Bitmap]::new($image,128,128)
$handle=[System.Drawing.Icon]::FromHandle($bmp.GetHicon())
$stream=[IO.File]::Create("$bundle\Rainling.ico")
try{$handle.Save($stream)}finally{$stream.Dispose();$handle.Dispose();$bmp.Dispose();$image.Dispose()}
node shared.mjs $bundle
if($LASTEXITCODE){throw "Shared logic failure"}
$fx=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
& "$fx\csc.exe" /nologo /target:exe /optimize+ /platform:x64 "/out:$bundle\Bounds.exe" "/r:$fx\WPF\UIAutomationClient.dll" "/r:$fx\WPF\UIAutomationTypes.dll" "/r:$fx\WPF\WindowsBase.dll" Bounds.cs
if($LASTEXITCODE){throw "Bounds helper failed"}
if($Zip){
    Copy-Item -LiteralPath 'README.md' -Destination "$dest\README.md" -Force
    $file=Join-Path $root 'Rainling-Windows-x64.zip'
    tar.exe -a -cf $file -C $root Rainling
    if($LASTEXITCODE){throw "ZIP failed"}
    Get-FileHash $file
}
Write-Output "$dest\Rainling.exe"
