@echo off
powershell.exe -NoProfile -File "%~dp0Start-Tablet.ps1" -Update
if errorlevel 1 pause
