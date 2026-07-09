@echo off
rem SuperStreaming - abrir como app de escritorio (doble clic aqui).
rem Lanza el servidor local y abre la app en una ventana sin barras.
title SuperStreaming
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0superstreaming-launcher.ps1" %*
