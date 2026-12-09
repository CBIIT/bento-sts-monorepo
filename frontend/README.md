# MDB Frontend

React and TypeScript frontend for Browse Models.

## Run

From `frontend/`:

```sh
npm ci
cp .env.example .env
npm run dev
```

Open http://127.0.0.1:25173.

## API configuration

Set `BE_API_BASE_URL` in `.env`:

```ini
BE_API_BASE_URL=
```

Empty uses MSW mock data. Set a backend URL, such as `http://127.0.0.1:8000`, to use the real API. Restart after changing `.env`; rebuild for preview.

## Build and checks

```sh
npm run build:preview
npm run lint
npm run typecheck
npm test
```
