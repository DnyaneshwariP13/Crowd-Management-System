# Stage 1: Build production static bundle
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

ARG VITE_APP_NAME="Crowd Management System"
ARG VITE_API_BASE_URL="https://hiring-dev.internal.kloudspot.com/api"
ARG VITE_SOCKET_URL="https://hiring-dev.internal.kloudspot.com"
ARG VITE_SOCKET_PATH="/socket.io/"

ENV VITE_APP_NAME=$VITE_APP_NAME \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_SOCKET_URL=$VITE_SOCKET_URL \
    VITE_SOCKET_PATH=$VITE_SOCKET_PATH

COPY . .
RUN npm run build

# Stage 2: Lightweight non-root Nginx runtime
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
