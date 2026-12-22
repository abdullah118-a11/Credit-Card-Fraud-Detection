# Fraud Detection frontend

React + TypeScript (Vite) website for the final year project **Intelligent Credit Card Fraud
Detection System**. It talks to the FastAPI backend in the repository root (`../`).

Pages: `/` (Home), `/dashboard`, `/check`, `/history`, `/history/:id`, `/docs`.

**To install and run the whole project, follow [docs/HOW_TO_RUN.md](../docs/HOW_TO_RUN.md).**

## Short version

With the backend already running on port 8000:

```powershell
cd frontend
npm ci
copy .env.example .env    # then set API_KEY to one value of API_KEYS in ../.env
npm run dev               # http://localhost:5173
```

## How the API key is kept out of the browser

The browser only calls same-origin `/api/v1/...`. The Vite dev and preview servers proxy `/api`
to `BACKEND_URL` and add the `X-API-Key` header on the server side (`vite.config.ts`).
`API_KEY` and `BACKEND_URL` have no `VITE_` prefix, so Vite never puts them in the bundle.
If the backend cannot be reached, the proxy answers `502` with `X-Proxy-Error: backend-unreachable`,
which the website shows as "Backend is offline".

Never rename these variables with a `VITE_` prefix, and never commit `.env`.

## Commands

| Command                           | What it does                                                           |
| --------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                     | Dev server on port 5173                                                |
| `npm run typecheck`               | TypeScript (strict)                                                    |
| `npm run lint`                    | ESLint                                                                 |
| `npm run format` / `format:check` | Prettier                                                               |
| `npm test`                        | Vitest (API calls mocked with MSW; tests never touch the real backend) |
| `npm run build`                   | Type-check and production build into `dist/`                           |
| `npm run preview`                 | Serve the build on port 4173, with the same proxy                      |

On Windows, run `npm test` from PowerShell. From Git Bash, Vitest can fail with "failed to find
the runner", because Git Bash passes the drive letter in upper case.

## Code layout

| Folder            | Contents                                                        |
| ----------------- | --------------------------------------------------------------- |
| `src/api/`        | API client, endpoint functions, TanStack Query hooks, types     |
| `src/pages/`      | One component per page                                          |
| `src/components/` | Layout, UI building blocks, charts, docs renderer               |
| `src/content/`    | Text for the Docs and Home pages (SRS, API, project status)     |
| `src/lib/`        | Formatting, dates, form schema, sample transactions and helpers |
| `src/styles/`     | Design tokens and base styles                                   |
