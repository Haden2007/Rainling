param([string]$Studio = (Split-Path -Parent ${env:DevEco Studio}))
$ErrorActionPreference = 'Stop'
$env:DEVECO_SDK_HOME = Join-Path $Studio 'sdk'
$env:JAVA_HOME = Join-Path $Studio 'jbr'
$env:Path = "$Studio\tools\node;$Studio\tools\ohpm\bin;$env:JAVA_HOME\bin;$env:Path"
Push-Location $PSScriptRoot
try {
  & "$Studio\tools\ohpm\bin\ohpm.bat" install
  if ($LASTEXITCODE) { throw 'ohpm install failed' }
  & "$Studio\tools\hvigor\bin\hvigorw.bat" assembleHap --mode module -p module=entry@default -p product=default -p buildMode=debug --no-daemon
  if ($LASTEXITCODE) { throw 'HAP build failed' }
} finally { Pop-Location }
