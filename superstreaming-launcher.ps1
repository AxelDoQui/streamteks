<#
  SuperStreaming - lanzador de escritorio (sin dependencias externas).

  Levanta un servidor estatico local con System.Net.HttpListener (integrado en
  Windows) y abre la app en Microsoft Edge (o Chrome) en modo aplicacion, es
  decir en una ventana sin barras ni pestanas, para que se vea como una app de
  escritorio. Al cerrar esa ventana, el servidor se detiene solo.

  Un servidor local es necesario (no vale abrir index.html con doble clic):
  el Service Worker requiere un contexto seguro (localhost) y el navegador
  bloquea fetch('config.json') desde file://.

  Parametros:
    -Port <int>   Puerto preferido (por defecto 8788). Se mantiene fijo para
                  que la identidad de la PWA (y su instalacion) sean estables;
                  si esta ocupado, se busca el siguiente libre.
    -ServeOnly    Solo sirve los ficheros (no abre navegador). Util para pruebas
                  o para instalar/usar la PWA manualmente. Se detiene con Ctrl+C
                  o cerrando esta ventana.
#>

param(
  [int]$Port = 8788,
  [switch]$ServeOnly
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$rootFull = [System.IO.Path]::GetFullPath($root)

# --- Instancia unica: evita que varios dobles clic apilen servidores/ventanas ---
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Local\SuperStreamingLauncher', [ref]$createdNew)
if (-not $createdNew) {
  Write-Host ""
  Write-Host "  SuperStreaming ya esta abierto (solo se permite una instancia)." -ForegroundColor Yellow
  Start-Sleep -Seconds 2
  exit 0
}

# --- Mapa extension -> Content-Type (critico para SW y manifest) ---
$mime = @{
  '.html'        = 'text/html; charset=utf-8'
  '.js'          = 'text/javascript; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.png'         = 'image/png'
  '.ico'         = 'image/x-icon'
  '.svg'         = 'image/svg+xml'
  '.txt'         = 'text/plain; charset=utf-8'
  '.map'         = 'application/json; charset=utf-8'
}

# --- Buscar un puerto libre a partir del preferido ---
function Test-PortFree([int]$p) {
  try {
    $l = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $p)
    $l.Start(); $l.Stop(); return $true
  } catch { return $false }
}

$tries = 0
while (-not (Test-PortFree $Port) -and $tries -lt 25) { $Port++; $tries++ }
$baseUrl = "http://localhost:$Port/"

# --- Arrancar el servidor ---
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add($baseUrl)
try {
  $listener.Start()
} catch [System.Net.HttpListenerException] {
  Write-Host ""
  Write-Host "No se pudo abrir el servidor local en $baseUrl" -ForegroundColor Red
  Write-Host "Detalle: $($_.Exception.Message)"
  Write-Host "Sugerencia: cierra otras instancias, o reserva la URL una vez con:"
  Write-Host "  netsh http add urlacl url=$baseUrl user=$env:USERNAME"
  Read-Host "Pulsa Enter para salir"
  exit 1
}

Write-Host ""
Write-Host "  SuperStreaming corriendo en $baseUrl" -ForegroundColor Cyan
if ($ServeOnly) {
  Write-Host "  (modo servidor) Cierra ESTA ventana o pulsa Ctrl+C para detener." -ForegroundColor DarkGray
} else {
  Write-Host "  Cierra la VENTANA DE LA APP para salir." -ForegroundColor DarkGray
}
Write-Host ""

# --- Localizar navegador (Edge preferido, luego Chrome) ---
function Find-Browser {
  $candidates = @(
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe')
  )
  foreach ($c in $candidates) { if ($c -and (Test-Path $c)) { return $c } }
  return $null
}

$proc = $null
if (-not $ServeOnly) {
  $browser = Find-Browser
  # Perfil dedicado: fuerza una instancia aislada, asi sabemos cuando se cierra
  # la ventana (y aisla cookies/cache/Service Worker de la app).
  $profileDir = Join-Path $env:LOCALAPPDATA 'SuperStreaming\browser-profile'
  New-Item -ItemType Directory -Force -Path $profileDir | Out-Null

  if ($browser) {
    # La extension pinta la barra lateral (volver al menu + favoritos) dentro
    # de las webs de las plataformas; se carga solo en este perfil dedicado.
    $extDir = Join-Path $root 'extension'
    $argLine = "--app=$baseUrl --user-data-dir=`"$profileDir`" --load-extension=`"$extDir`" --no-first-run --no-default-browser-check"
    $proc = Start-Process -FilePath $browser -ArgumentList $argLine -PassThru
  } else {
    Write-Host "  No se encontro Edge ni Chrome; abriendo en el navegador por defecto." -ForegroundColor Yellow
    Write-Host "  Cierra ESTA ventana para detener el servidor." -ForegroundColor DarkGray
    Start-Process $baseUrl
  }
}

# --- Bucle de servicio: sirve peticiones hasta que se cierra la app ---
$pending = $null
try {
  while ($true) {
    if ($proc -and $proc.HasExited) { break }
    if ($null -eq $pending) { $pending = $listener.GetContextAsync() }

    # Espera hasta 400 ms por una peticion; si no llega, revisa si la app cerro.
    if (-not $pending.Wait(400)) { continue }

    $ctx = $pending.Result
    $pending = $null

    try {
      $absPath = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
      if ([string]::IsNullOrEmpty($absPath) -or $absPath -eq '/') { $absPath = '/index.html' }
      $rel = $absPath.TrimStart('/')
      $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))

      # Seguridad: no servir nada fuera de la carpeta de la app.
      if (-not $full.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        $ctx.Response.StatusCode = 403
      } elseif ([System.IO.File]::Exists($full)) {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        $ct = $mime[$ext]; if (-not $ct) { $ct = 'application/octet-stream' }
        $bytes = [System.IO.File]::ReadAllBytes($full)
        $ctx.Response.ContentType = $ct
        $ctx.Response.Headers['Cache-Control'] = 'no-cache'
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $ctx.Response.StatusCode = 404
        $msg = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
        $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
      }
    } catch {
      try { $ctx.Response.StatusCode = 500 } catch {}
    } finally {
      try { $ctx.Response.Close() } catch {}
    }
  }
} finally {
  try { $listener.Stop() } catch {}
  try { $listener.Close() } catch {}
  try { $mutex.ReleaseMutex() } catch {}
  try { $mutex.Dispose() } catch {}
  Write-Host "  Servidor detenido." -ForegroundColor DarkGray
}
