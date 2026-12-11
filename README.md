# Áurea Inmobiliaria UI

Interfaz web en **Angular 22** + **Bootstrap 5** (standalone components, signals, `@if`/`@for`, Reactive Forms, pestañas ARIA `tablist`, skeletons semánticos `aria-busy="true"` y marca gráfica inmobiliaria) para administrar **Edificios y Departamentos** consumiendo [`biblioteca-api`](../biblioteca-api).

**Autor del modelo:** HUAMANI YATACO, CRISTHIAN FELIX

## Pantallas

- **Portal inmobiliario (`/`)**: landing con hero WebP, tarjetas `rounded-2xl`, botón **Simular datos**, pestañas (`Catálogo de departamentos`, `Edificios y encargados`, `Registrar (Formularios)` con validación Angular + Backend, `Fotos WebP y contratos`, `Bitácora de actividad`), filtros y footer multi-columna.
- **Detalle y visor digital (`/departamentos/:id`)**: ficha completa (`habitaciones`, `baños`, `precioAlquiler`, `estado`, edificio, encargado y teléfono) y pestañas para lector TXT/MD/PDF/imagen, datos del edificio y bitácora del inmueble.
- **Panel y Logs (`/panel`, `/panel?tab=logs`)**: indicadores globales, ocupación por edificio, registro de actividad y descarga de `bitacora-inmobiliaria.log`.
- **Departamentos (`/departamentos`, `/departamentos/nuevo`, `/departamentos/:id/editar`)**: listado responsivo con filtros, alquiler/liberación rápida, formulario validado con conversión automática de imágenes a **WebP** en el navegador y subida de fichas/contratos.
- **Edificios (`/edificios`, `/edificios/nuevo`, `/edificios/:id/editar`)**: gestión de `direccion`, `telefono`, `encargado`, `cantidadDepartamentos`, foto de fachada WebP y control de capacidad.

## Ejecutar en local

Requisitos: Node.js 22+ y el backend `edificios-api` corriendo en `http://localhost:8080`.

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

La URL del backend se inyecta **en tiempo de ejecución** mediante `/config.js` (generado al iniciar el contenedor con `nginx/40-runtime-config.sh`):

1. Configura la variable de entorno `API_URL=https://tu-backend.up.railway.app/api`.
2. Genera el dominio público y cópialo en `CORS_ALLOWED_ORIGINS` del backend.
