# FT-6: Editing a note can change fields it should not

**Type:** Bug (security) · **Risk:** Needs approval

## What is wrong

`PATCH /notes/:id` applies whatever fields the request sends. A caller can move a note to another clip, or overwrite its id, author, frame or creation time.

## How to reproduce

1. Add a note to clip `scene-01`.
2. `PATCH /notes/<note id>` with `{ "clip": "scene-02", "resolved": true }`

The note is now on `scene-02`. Only `resolved` should have been allowed to change.

## Files involved

- `src/app.ts`

## Done when

- `PATCH` can change `text` and `resolved`, and nothing else.
- A body that contains any other field is refused with 400, and the note is left unchanged.
- `text` must be a non-empty string of 2000 characters or fewer. `resolved` must be `true` or `false`. Anything else is refused with 400.
- A body with neither `text` nor `resolved` is refused with 400.
