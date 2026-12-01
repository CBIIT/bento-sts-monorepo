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
