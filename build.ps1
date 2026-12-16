param([string]$Studio = (Split-Path -Parent ${env:DevEco Studio}),[switch]$PublicOnly,[switch]$Duo,[switch]$Pixel,[switch]$Phone)
$ErrorActionPreference = 'Stop'
$env:DEVECO_SDK_HOME = Join-Path $Studio 'sdk'
$env:JAVA_HOME = Join-Path $Studio 'jbr'
$env:Path = "$Studio\tools\node;$Studio\tools\ohpm\bin;$env:JAVA_HOME\bin;$env:Path"
$project=$PSScriptRoot
$filename='Rainling-Harmony-Private.hap'
if($Phone){
  & "$Studio\tools\node\node.exe" "$PSScriptRoot\tools\prepare-duo.mjs" --pixel --phone
  if($LASTEXITCODE){throw 'Phone staging failed'}
  $project=Join-Path $PSScriptRoot 'build/RainlingPhone'
  $filename='Rainling-Phone-Harmony-Private.hap'
}elseif($Pixel){
  & "$Studio\tools\node\node.exe" "$PSScriptRoot\tools\prepare-duo.mjs" --pixel
  if($LASTEXITCODE){throw 'Pixel staging failed'}
  $project=Join-Path $PSScriptRoot 'build/RainlingPixel'
  $filename='Rainling-Pixel-Harmony-Private.hap'
  if(!([IO.File]::ReadAllText("$project/build-profile.json5").Contains('signingConfigs'))){
    & "$project\tools\devecocli.cmd" signature generate --product default
    if($LASTEXITCODE){throw 'Pixel signing setup failed'}
  }
}elseif($Duo){
  & "$Studio\tools\node\node.exe" "$PSScriptRoot\tools\prepare-duo.mjs"
  if($LASTEXITCODE){throw 'Duo staging failed'}
  $project=Join-Path $PSScriptRoot 'build/RainlingDuo'
  $filename='Rainling-Duo-Harmony-Private.hap'
  if(!([IO.File]::ReadAllText("$project/build-profile.json5").Contains('signingConfigs'))){
    & "$project\tools\devecocli.cmd" signature generate --product default
    if($LASTEXITCODE){throw 'Duo signing setup failed'}
  }
}
$seed=Join-Path $project 'entry\src\main\resources\rawfile\rainling_default.bin'
if(Test-Path -LiteralPath $seed){throw 'Unexpected private resource in the source tree. Verify its origin before building.'}
Push-Location $project
try {
  if(!$PublicOnly){ & "$PSScriptRoot\android\Private-Key.ps1" -OutputFile $seed }
  & "$Studio\tools\ohpm\bin\ohpm.bat" install
  if ($LASTEXITCODE) { throw 'ohpm install failed' }
  & "$Studio\tools\hvigor\bin\hvigorw.bat" assembleHap --mode module -p module=entry@default -p product=default -p buildMode=debug --no-daemon
  if ($LASTEXITCODE) { throw 'HAP build failed' }
  $out='entry/build/default/outputs/default'
  $built=Join-Path $out 'entry-default-signed.hap'
  if(!$PublicOnly){
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path $built).Path)
    try {
      $resource=$archive.GetEntry('resources/rawfile/rainling_default.bin')
      if(!$resource){throw 'Missing personal bootstrap resource'}
      $reader=[IO.StreamReader]::new($resource.Open())
      try{if($reader.ReadToEnd() -cne [IO.File]::ReadAllText($seed)){throw 'Unexpected personal bootstrap resource'}}finally{$reader.Dispose()}
    }finally{$archive.Dispose()}
    [IO.Directory]::CreateDirectory((Join-Path $PSScriptRoot 'dist/Private')) | Out-Null
    Copy-Item -LiteralPath $built -Destination (Join-Path $PSScriptRoot "dist/Private/$filename") -Force
  }
} finally {
  if(!$PublicOnly -and (Test-Path -LiteralPath $seed)){Remove-Item -LiteralPath $seed -Force}
  Pop-Location
}
