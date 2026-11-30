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

FROM nginxinc/nginx-unprivileged:1.28-alpine AS production
ARG BE_API_BASE_URL=
ENV API_UPSTREAM=${BE_API_BASE_URL:-http://127.0.0.1:8000}
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 8080
