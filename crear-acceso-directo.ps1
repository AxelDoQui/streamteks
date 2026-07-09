<#
  Crea un acceso directo "SuperStreaming" en el Escritorio, con el icono de la
  app, que lanza SuperStreaming.cmd. La ventana de consola arranca minimizada.
#>
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
$lnkPath = Join-Path $desktop 'SuperStreaming.lnk'

$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($lnkPath)
$lnk.TargetPath       = (Join-Path $here 'SuperStreaming.cmd')
$lnk.WorkingDirectory = $here
$lnk.IconLocation     = (Join-Path $here 'icons\app.ico')
$lnk.Description       = 'SuperStreaming - panel de streaming'
$lnk.WindowStyle      = 7   # arrancar minimizado
$lnk.Save()

Write-Host ""
Write-Host "Acceso directo creado en el Escritorio:" -ForegroundColor Green
Write-Host "  $lnkPath"
Write-Host ""
