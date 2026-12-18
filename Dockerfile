# syntax=docker/dockerfile:1

FROM node:22.14.0-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Non-secret build-time Vite configuration. Defaults to relative API paths
# suitable for reverse-proxy routing in TASK-OPS-02.
ARG VITE_API_BASE_URL=""
ARG VITE_GOOGLE_CLIENT_ID=""

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}

COPY . .
RUN npm run build

FROM nginx:1.27.4-alpine

# Copy custom Nginx configuration (non-root on port 8080).
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

# Ensure Nginx runtime directories are writable by the non-root nginx user.
RUN mkdir -p /tmp/nginx_client_temp /tmp/nginx_proxy_temp /tmp/nginx_fastcgi_temp /tmp/nginx_uwsgi_temp /tmp/nginx_scgi_temp \
    && chown -R nginx:nginx /tmp/nginx_* /usr/share/nginx/html /var/cache/nginx /var/log/nginx

USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["wget", "-q", "--spider", "http://127.0.0.1:8080/"]

CMD ["nginx", "-g", "daemon off;"]
