FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY public ./public
ARG BE_API_BASE_URL=
ENV BE_API_BASE_URL=${BE_API_BASE_URL}
RUN npm run build

FROM ghcr.io/nginx/nginx-unprivileged:stable-alpine-slim@sha256:bb9e3d088ffe714630d4b7bc8f76dd27dd905b24c4436819069555db5fd81e00 AS production
USER root
RUN --mount=type=secret,id=build_ca,target=/etc/ssl/cert.pem \
    apk add --no-cache 'libcrypto3>=3.5.9-r2' 'libssl3>=3.5.9-r2' \
        'busybox>=1.37.0-r32' 'busybox-binsh>=1.37.0-r32' 'ssl_client>=1.37.0-r32'
USER 101
ARG BE_API_BASE_URL=
ENV API_UPSTREAM=${BE_API_BASE_URL:-http://127.0.0.1:8000}
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 8080
