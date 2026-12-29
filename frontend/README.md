# MDB Frontend

React and TypeScript frontend for Browse Models.

## Run

Start the backend, then run from `frontend/`:

```sh
npm ci
cp .env.example .env
npm run dev
```

Open http://127.0.0.1:25173.

## API configuration

Set `BE_API_BASE_URL` in `.env`:

```ini
BE_API_BASE_URL=http://127.0.0.1:8000
```

## Build and checks

```sh
npm run build:preview
npm run lint
npm run typecheck
npm test
```
