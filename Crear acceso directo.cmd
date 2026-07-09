@echo off
rem Crea un acceso directo de SuperStreaming en el Escritorio (con icono).
title Crear acceso directo - SuperStreaming
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0crear-acceso-directo.ps1"
echo.
pause
