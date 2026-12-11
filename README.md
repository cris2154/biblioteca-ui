# Residencial Gestión UI

Interfaz web en **Angular 22** + **Bootstrap 5** (standalone components, signals, `@if`/`@for`, Reactive Forms, skeletons semánticos `aria-busy="true"`) para administrar **Edificios y Departamentos** consumiendo la API Spring Boot + JPA (`biblioteca-api`).

**Autor del modelo:** HUAMANI YATACO, CRISTHIAN FELIX

## Pantallas

- **Portal inmobiliario (`/`)**: landing con hero ilustrado WebP, métricas en vivo, tarjetas de edificios administrados, buscador y filtros por edificio y estado (`DISPONIBLE`, `ALQUILADO`, `RESERVADO`, `MANTENIMIENTO`), tarjetas de departamentos y footer multi-columna.
- **Detalle y visor digital (`/departamentos/:id`)**: ficha completa (`habitaciones`, `baños`, `precioAlquiler`, `estado`, edificio, encargado y teléfono), lectura en línea de archivos TXT/MD/PDF/imagen, descarga de foto WebP y adjunto binario.
- **Estadísticas (`/panel`)**: indicadores globales, ocupación por edificio con barra de progreso y listado de unidades recientes.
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
