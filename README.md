# 🖥️ Biblioteca UI

Interfaz web en **Angular 22** + **Bootstrap 5** (standalone components, signals, `@if`/`@for`, Reactive Forms, skeletons semánticos) para gestionar autores, libros, portadas WebP, lectura digital y préstamos consumiendo [`biblioteca-api`](../biblioteca-api).

## Pantallas

- **Portal de usuario (`/`)**: landing con hero ilustrado, métricas, colecciones temáticas, buscador, filtros por género/lectura digital, tarjetas con portadas WebP, sección de lectura digital y footer completo.
- **Lector y ficha (`/libros/:id`)**: lectura en línea de archivos TXT/MD/PDF/imagen, ajuste de fuente, descarga de portada WebP y archivo adjunto.
- **Estadísticas (`/panel`)**: resumen del catálogo, últimos registros y libros agotados.
- **Libros (`/libros`)**: listado de gestión con portadas en miniatura, filtros, préstamos/devoluciones, edición y eliminación (`<dialog>` nativo).
- **Formulario de libro (`/libros/nuevo`, `/libros/:id/editar`)**: conversión automática de imágenes a **WebP** en el navegador antes de subirlas, subida de archivos PDF/TXT/MD/imagen y validaciones accesibles.
- **Autores (`/autores`, `/autores/nuevo`, `/autores/:id/editar`)**: catálogo de autores, conteo de libros y bloqueo de borrado cuando tienen libros asociados.

## Ejecutar en local

Requisitos: Node.js 22+ y tener `biblioteca-api` corriendo en `http://localhost:8080`.

```bash
npm install
npm start
```

Abrir http://localhost:4200.

## Build y pruebas

```bash
npm run build   # genera dist/biblioteca-ui/browser
npm test        # pruebas unitarias con Vitest
```

## Despliegue en Railway

El repositorio incluye `Dockerfile` (Angular + Nginx 1.27 Alpine) y `railway.json`.

La URL del backend se inyecta **en tiempo de ejecución** mediante `/config.js` (generado al iniciar el contenedor con `nginx/40-runtime-config.sh`), por lo que no hace falta recompilar la imagen si cambia la URL de la API.

1. En Railway, crea un servicio desde este repositorio (`New Project → Deploy from GitHub repo`).
2. Configura la variable de entorno:
   - `API_URL=https://tu-backend.up.railway.app/api`
3. Genera el dominio público (**Settings → Networking → Generate Domain**).
4. Copia ese dominio (con `https://`) en la variable `CORS_ALLOWED_ORIGINS` del servicio `biblioteca-api`.
