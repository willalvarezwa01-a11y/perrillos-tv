@echo off
title Perrillos TV - Servidor web
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js no esta instalado en esta PC.
  echo  Descargalo gratis en: https://nodejs.org
  echo  Instala la version LTS y vuelve a abrir este archivo.
  echo.
  pause
  exit /b 1
)
node server.mjs
pause
