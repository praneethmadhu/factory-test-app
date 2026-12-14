# Clip Notes (factory test app)

A small practice app for the software factory. Reviewers leave notes on a video clip at a timecode, attach a file, and mark notes resolved.

It runs as a Cloudflare Worker with Neon Postgres for notes and R2 for attachments. Tests and local dev use an in-memory mode, so nothing here needs an account until you deploy.

## Run it

```
npm ci
npm run check   # type-check and tests
npm run dev     # http://localhost:8787 in memory mode
```

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/` | The page |
| GET | `/health` | `{ "ok": true }` |
| POST | `/notes` | Create a note: `{ clip, timecode, text, author? }` |
| GET | `/notes?clip=&limit=&offset=` | Notes for a clip, in timecode order |
| PATCH | `/notes/:id` | Update a note |
| DELETE | `/notes/:id` | Delete a note and its attachments |
| GET | `/stats?clip=` | Open and resolved counts for a clip |
| PUT | `/attachments/:noteId/:filename` | Upload an attachment (PNG, JPEG, PDF or text, 5 MB at most) |
| GET | `/attachments/:noteId/:filename` | Download an attachment |

Timecodes are `HH:MM:SS:FF` at 24 frames a second.

## Deploy (later, once the accounts exist)

1. Create a Neon project for this app and apply `schema.sql`.
2. `wrangler r2 bucket create factory-test-app-files`
3. `wrangler secret put DATABASE_URL`
4. `npm run deploy`

## Tickets

The practice tickets are in `tickets/`. Each says what is wrong, how to reproduce it, and when it is done.
