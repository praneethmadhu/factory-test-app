# FT-7: Fetch a single note by its id

**Type:** Feature · **Risk:** Low

**UX:** no

## What is wanted

There is no way to fetch one note. Add `GET /notes/:id`.

## How it behaves today

```
GET /notes/<note id>
```

returns 405.

## Files involved

- `src/app.ts`
- `README.md` (the API table)

## Done when

- `GET /notes/:id` returns 200 and the note, in the same shape that `POST /notes` returns.
- An id that does not exist returns 404 with `{ "error": "Note not found" }`.
- `PATCH` and `DELETE` on the same path behave as before.
- The API table in `README.md` lists the new route.
