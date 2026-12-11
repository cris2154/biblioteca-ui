# 🖥️ Biblioteca UI

Interfaz web en **Angular 22** (standalone components, signals, `@if`/`@for`, Reactive Forms) para gestionar autores, libros, préstamos y devoluciones consumiendo [`biblioteca-api`](../biblioteca-api).

## Pantallas

- **Panel (`/`)**: resumen en tiempo real del catálogo (títulos, disponibles, ejemplares en estantería y autores), últimos registros y libros agotados.
- **Libros (`/libros`)**: listado con búsqueda por texto, filtros por género, autor y disponibilidad, acciones rápidas de **Prestar** / **Devolver**, edición y eliminación con confirmación (`<dialog>` nativo).
- **Formulario de libro (`/libros/nuevo`, `/libros/:id/editar`)**: validaciones en cliente tras interacción y sincronización de errores de validación del servidor (400/409).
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
