@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Evaluation CDR - ANAMED

echo.
echo   ============================================
echo    Evaluation CDR - ANAMED - Grille v2.4
echo   ============================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :sans_node

if not exist "node_modules\" (
  echo   Premiere utilisation : installation des composants...
  call npm.cmd install
  if errorlevel 1 goto :echec
)

echo   Construction de la version a jour...
call npm.cmd run build
if errorlevel 1 goto :echec

echo   Demarrage du serveur local...
node serveur.mjs
if errorlevel 1 goto :echec

exit /b 0

:sans_node
echo   [ERREUR] Node.js n'est pas installe sur ce poste.
echo.
echo   Installez Node.js (version 20 ou plus recente) depuis :
echo   https://nodejs.org/fr/download
echo.
echo   Puis relancez ce fichier.
echo.
pause
exit /b 1

:echec
echo.
echo   [ERREUR] Le demarrage a echoue.
echo   Lisez le message ci-dessus, puis relancez ce fichier.
echo.
pause
exit /b 1
