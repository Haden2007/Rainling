@echo off
setlocal
pushd "%~dp0.." || exit /b 1
set "PROJECT_PATH=G:\Apps\HarmonyOS\Rainling"
set "DEVECO_PATH=G:\Apps\HarmonyOS\Studio\DevEco Studio"
set "DEVECO_SDK_HOME=%DEVECO_PATH%\sdk"
set "JAVA_HOME=%DEVECO_PATH%\jbr"
set "PATH=%DEVECO_PATH%\tools\node;%DEVECO_PATH%\tools\ohpm\bin;%DEVECO_PATH%\tools\hvigor\bin;%DEVECO_SDK_HOME%\default\openharmony\toolchains;%JAVA_HOME%\bin;%PATH%"
set "DEVECO_CLI_DISABLE_TELEMETRY=1"
set "DEVECO_CLI_DISABLE_UPDATE=all"
set "DEVECO_CLI_SKIP_VERSION_CHECK=1"
set "CLI_JS=G:\Apps\HarmonyOS\CLI\node_modules\@deveco\deveco-cli\dist\cli.js"
if /i "%~1"=="check-arkts" (
  "%DEVECO_PATH%\tools\node\node.exe" "tools\check-arkts.mjs" %*
) else (
  "%DEVECO_PATH%\tools\node\node.exe" "%CLI_JS%" %*
)
set "rc=%ERRORLEVEL%"
popd
exit /b %rc%
