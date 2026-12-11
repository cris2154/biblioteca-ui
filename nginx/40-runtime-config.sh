#!/bin/sh
# Escribe la URL de la API (variable de entorno API_URL) para que Angular la lea al cargar.
set -e
cat > /usr/share/nginx/html/config.js <<EOF
window.__env = { apiUrl: '${API_URL}' };
EOF
echo "config.js generado con API_URL=${API_URL}"
