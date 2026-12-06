# e2e-conventions-app

Test repo: DCO, commitlint, semantic PR titles (UC-15.9)

A small Express + PostgreSQL notes app.

## Routes

| Method | Path | Result |
| --- | --- | --- |
| GET | `/health`, `/healthz` | `{ "status": "ok" }` |
| GET | `/` | Notes page |
| GET | `/api/notes` | All notes, by id |
| GET | `/api/notes/:id` | One note; 404 if missing, 400 for a bad id |
| POST | `/api/notes` | Create `{ title, body? }`; title 1–100 characters, body up to 2000; 400 otherwise |
| DELETE | `/api/notes/:id` | 204; 404 if missing |

## Run

```sh
docker compose up --build    # app on http://localhost:3000, PostgreSQL on 5432
```

Without Docker: start PostgreSQL, set `DATABASE_URL` (default `postgres://app:app@localhost:5432/app`), then `npm ci && npm start`.

## Checks

```sh
npm run lint
npm test     # unit tests; no database needed
```
