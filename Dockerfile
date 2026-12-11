# ---------- Etapa 1: build de Angular ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---------- Etapa 2: servidor Nginx ----------
FROM nginx:1.27-alpine

# Plantilla: nginx sustituye ${PORT} al arrancar (Railway define PORT)
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
# Genera /config.js con la URL de la API (variable API_URL)
COPY nginx/40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh

COPY --from=build /app/dist/biblioteca-ui/browser /usr/share/nginx/html

ENV PORT=8080
ENV API_URL=http://localhost:8080/api
EXPOSE 8080
