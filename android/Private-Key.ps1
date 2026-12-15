param([Parameter(Mandatory=$true)][string]$OutputFile,[switch]$Water)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSVersion.Major -eq 5){$env:PSModulePath=Join-Path $PSHOME 'Modules'}
$path=Join-Path $env:LOCALAPPDATA 'Rainling\deepseek.dpapi'
if(!(Test-Path -LiteralPath $path)){throw 'No local private key. Use -PpublicOnly for a public APK or -PublicOnly for a public HAP.'}
if($Water){$path=Join-Path $env:LOCALAPPDATA 'Rainling\AndroidWaterBuild.dpapi'}
$protected=ConvertTo-SecureString ((Get-Content -LiteralPath $path -Raw).Trim())
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($protected)
try{
  $secret=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  if($Water){if($secret -notmatch '^cgk_v1_[a-zA-Z0-9_-]{20,160}$'){throw 'Invalid relay token'}}
  elseif($secret -notmatch '^sk-[0-9a-zA-Z_-]{20,128}$'){throw 'Invalid local key format'}
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($OutputFile))|Out-Null
  [IO.File]::WriteAllText($OutputFile,$secret,[Text.Encoding]::ASCII)
}finally{
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $protected.Dispose()
  $secret=$null
}
