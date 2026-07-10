# Samsung (Tizen)

Samsung es la que más fricción tiene: hace falta **Tizen Studio** para firmar
el paquete (no hay atajo por npm).

## 1. Modo desarrollador en la tele (una vez por tele)

1. En la TV, abre **Apps** y teclea con el mando **1 2 3 4 5** (o 8-4-1-5-9-3
   en modelos antiguos) hasta que salga el diálogo *Developer mode*.
2. Ponlo **On** y escribe la **IP de tu PC**. Reinicia la tele.

## 2. En el PC (una vez)

1. Instala **Tizen Studio** (con *TV Extensions*): https://developer.tizen.org
2. En *Certificate Manager* crea un **certificado Samsung** (cuenta Samsung
   gratuita) marcando el perfil para TV; incluye el DUID de tu tele (aparece
   al conectarla en *Device Manager*).

## 3. Empaquetar e instalar

Con la TV conectada en *Device Manager* (misma red):

```
tizen package -t wgt -s <tu-perfil-certificado> -- tv/tizen
tizen install -n StreamTeks.wgt -t <nombre-de-tu-tv>
```

(O desde Tizen Studio: *File → Import → Tizen Project* apuntando a `tv/tizen`,
y *Run As → Tizen Web Application* con la TV seleccionada.)

`config.xml` es un envoltorio "hosted": carga
`https://axeldoqui.github.io/streamteks/`, así que la app se actualiza sola
sin re-empaquetar.
