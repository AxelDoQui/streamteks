# SuperStreaming

PWA estática y minimalista: un panel personal con accesos directos a plataformas
de streaming. Al pulsar un botón intenta abrir la app nativa y, si no está
instalada, abre la versión web.

## Uso

Es 100% estático. Para desarrollo/prueba local:

```bash
python -m http.server 8000
```

Luego abre http://localhost:8000

## Configurar plataformas

Edita `config.json` (ver `platforms[]`). Sin build: guarda y recarga.

## Despliegue

Copia todos los archivos a cualquier servidor web que sirva por HTTPS
(requisito para instalar la PWA y registrar el Service Worker).

## Actualizar la app (caché)

El Service Worker sirve desde caché (`superstreaming-v1`). Tras cambiar archivos,
sube la versión del nombre de caché en `sw.js` (p. ej. `superstreaming-v2`) para
forzar la actualización en los clientes.

## Requisito HTTPS

La instalación de la PWA y el registro del Service Worker requieren HTTPS
(excepto en `localhost`). Sirve el sitio por HTTPS en producción.
