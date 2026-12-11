declare global {
  interface Window {
    __env?: { apiUrl?: string };
  }
}

/**
 * La URL de la API se lee de /config.js (generado al arrancar el contenedor
 * a partir de la variable API_URL en Railway). En local usa el backend en 8080.
 */
const rawUrl = (globalThis.window?.__env?.apiUrl || 'http://localhost:8080/api')
  .trim()
  .replace(/\/+$/, '');

export const environment = {
  apiUrl: rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`,
};
