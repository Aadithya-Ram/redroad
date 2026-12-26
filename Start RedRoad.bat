@echo off
title RedRoad simulation
set "PAGE=%~dp0simulation\index.html"

if not exist "%PAGE%" (
  echo.
  echo  Could not find the simulation folder.
  echo  If you opened this from inside a ZIP file, unzip the whole folder first.
  echo.
  pause
  exit /b 1
)

set "BROWSER="
for %%B in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
) do if not defined BROWSER if exist %%B set "BROWSER=%%~B"

if defined BROWSER (
  start "" "%BROWSER%" --new-window --start-maximized "%PAGE%"
) else (
  start "" "%PAGE%"
)
exit /b 0