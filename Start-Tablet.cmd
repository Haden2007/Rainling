@echo off
powershell.exe -NoProfile -File "%~dp0Start-Tablet.ps1"
if errorlevel 1 pause
