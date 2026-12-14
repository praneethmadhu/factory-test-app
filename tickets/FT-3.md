# FT-3: The second page of notes comes back empty

**Type:** Bug · **Risk:** Low

**UX:** no

## What is wrong

Paging through a clip's notes with `limit` and `offset` only works for the first page.

## How to reproduce

1. Add five notes to clip `scene-01`, at seconds 1 to 5.
2. `GET /notes?clip=scene-01&limit=2&offset=2`

The response has `"notes": []`. It should hold the third and fourth notes.

## Files involved

- `src/notes.ts`

## Done when

- `limit=2&offset=2` on five notes returns the third and fourth notes.
- `limit=2&offset=4` returns the fifth note only.
- An offset past the end returns an empty list, with `total` still 5.
- The first page behaves as before.
