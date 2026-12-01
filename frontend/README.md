# MDB Frontend

Minimal welcome page built with React, TypeScript, Vite, and the official USWDS stylesheet, following `.sdlc/context/architecture.md`.

## Local development

Use Node.js 22.12+ and npm.

```sh
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:25173. Vite serves the React application; opening `index.html` directly is no longer supported.

## Verification and production build

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

Deploy the generated `dist/` directory with a static web server. No API or database is needed for this welcome page. API transport, TanStack Query, and OpenAPI-derived types belong to subsequent API-backed features.

The page uses USWDS typography and layout utilities with local styles for centering and system dark mode. This is the requested simple welcome screen, not the Browse Models Figma implementation. The existing Browse Models CI workflow requires additional feature scripts and tests that are outside this starter's scope.

## Docker

From the repository root:

```sh
docker build -t mdb-frontend:local ./frontend
docker run --rm -p 127.0.0.1:8080:8080 mdb-frontend:local
```

Open http://localhost:8080. The build stage uses Node.js 22 and `npm ci`; the runtime serves only the Vite output through Nginx as the non-root `nginx` user on port 8080. SPA routes fall back to `index.html`; missing `/assets/` files return 404.

Local `.env` files and generated output are excluded from the build context. This UI container needs no MDB credentials and does not connect to Neo4j.

The runtime image is pinned by digest and installs `libcrypto3>=3.5.9-r2` and `libssl3>=3.5.9-r2`. If the build network requires a custom CA bundle, pass `--secret id=build_ca,src=/path/to/ca-bundle.pem` to `docker build`; the secret is mounted only during the package-install step.

Nginx's default entrypoint renders `nginx.conf.template`. `/api/` proxies to `API_UPSTREAM`, removing the `/api/` prefix (for example, `/api/v2/models/` becomes `/v2/models/`). Set `docker run -e API_UPSTREAM=http://api:8000 ...` on a shared container network, or provide a build default with `--build-arg BE_API_BASE_URL=http://api:8000`. Use a URL without a trailing slash. The fallback `http://127.0.0.1:8000` refers to the UI container itself. The welcome page does not call the API.

Vite still writes to `dist/`; no `public/` directory is required. `BE_API_BASE_URL` is not exposed to browser code automatically by Vite.
