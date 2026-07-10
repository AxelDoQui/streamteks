# LG (webOS)

El paquete ya está construido: **`com.streamteks.app_1.0.0_all.ipk`** (también
descargable desde `https://axeldoqui.github.io/streamteks/tv/webos/com.streamteks.app_1.0.0_all.ipk`).

## 1. Modo desarrollador en la tele (una vez por tele)

1. Crea una cuenta en https://webostv.developer.lge.com (gratis).
2. En la TV: LG Content Store → instala la app **Developer Mode** → entra con
   esa cuenta → **Dev Mode ON** (la tele se reinicia). Apunta la IP y la
   *passphrase* que muestra.
3. El modo desarrollador caduca a los ~50 días; la propia app tiene un botón
   para renovarlo.

## 2. Instalar desde el PC

```powershell
npx @webos-tools/cli ares-setup-device   # añade la TV: IP + passphrase, puerto 9922
npx @webos-tools/cli ares-install -d tv com.streamteks.app_1.0.0_all.ipk
```

La app aparece en la barra de apps de webOS con el icono de StreamTeks.

## Reconstruir el paquete (solo si cambias algo de esta carpeta)

```powershell
npx @webos-tools/cli ares-package tv/webos -o tv/webos
```
