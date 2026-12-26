/* Packs the whole simulation into one file, RedRoad.bat.
   The file is a Windows batch script and a web page at the same time: the batch part sits
   inside an HTML comment, so it copies itself to a .html file and opens that in the browser.
   Usage: node simulation/build-bat.js */
const fs = require('fs'), path = require('path');
const dir = __dirname, read = f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n');

const batch = `<!-- :
@echo off
title RedRoad simulation
set "OUT=%TEMP%\\RedRoad"
if not exist "%OUT%" md "%OUT%"
copy /y "%~f0" "%OUT%\\RedRoad.html" >nul
if errorlevel 1 (
  echo.
  echo  RedRoad could not write to your temp folder.
  echo  Please open the online version instead:
  echo  https://aadithya-ram.github.io/redroad/
  echo.
  pause
  exit /b 1
)
set "BROWSER="
for %%B in (
  "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"
  "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"
  "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"
  "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"
  "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"
) do if not defined BROWSER if exist %%B set "BROWSER=%%~B"
if defined BROWSER (
  start "" "%BROWSER%" --new-window --start-maximized "%OUT%\\RedRoad.html"
) else (
  start "" "%OUT%\\RedRoad.html"
)
exit /b 0
-->
`;
let page = read('index.html');
page = page.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${read('style.css')}\n</style>`);
page = page.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => {
  const js = read(f); if (/<\/script|<!--/i.test(js)) throw new Error(f + ' cannot be placed inside a page');
  return `<script>\n${js}\n</script>`;
});
if (/<script src=|<link rel="stylesheet"/.test(page)) throw new Error('something was not packed');
const out = path.join(dir, '..', 'RedRoad.bat');
fs.writeFileSync(out, (batch + page).replace(/\n/g, '\r\n'));
console.log(`RedRoad.bat, ${Math.round(fs.statSync(out).size / 1024)} KB`);
