# Deploy publico de la PWA

Esta carpeta es un snapshot estatico del dashboard "Crypto Lunaticos ·
Inteligencia de Dividendos". Se regenera con:

    python scripts/export_static.py

## Opcion 1 — GitHub Pages (gratis, HTTPS)

1. Creá un repositorio publico en GitHub (por ejemplo `cl-dividends`).
2. Subí el CONTENIDO de esta carpeta dist/ a la rama `main`
   (o usá `git init` dentro de dist/ y pushealo).
3. En el repo: Settings -> Pages -> Source: `main` / root -> Save.
4. En unos minutos queda en `https://<tu-usuario>.github.io/cl-dividends/`
   — abrilo en el celular y usá "Añadir a pantalla de inicio" (instala la PWA
   completa: requiere HTTPS, que Pages ya da).

## Opcion 2 — Netlify Drop (sin cuenta, mas rapido)

1. Entrá a https://app.netlify.com/drop
2. Arrastrá la carpeta dist/ completa.
3. Te da una URL HTTPS al instante; tambien sirve para instalar la PWA.

## Actualizar los datos

El export es un corte: cuando corras `python -m src.cl_gie.run` en la PC,
volvé a generar `python scripts/export_static.py` y subi de nuevo.
