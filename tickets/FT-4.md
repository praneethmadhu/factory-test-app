# FT-4: Stats for a clip with no notes show a broken percentage

**Type:** Bug · **Risk:** Low

## What is wrong

`GET /stats` for a clip that has no notes returns `"percentResolved": null`. The page then shows a blank where the percentage should be.

## How to reproduce

```
GET /stats?clip=never-reviewed
```

## Files involved

- `src/notes.ts`

## Done when

- A clip with no notes returns `{ "total": 0, "open": 0, "resolved": 0, "percentResolved": 0 }` plus its clip name.
- `percentResolved` is always a whole number from 0 to 100.
- Clips with notes behave as before.
