# FT-1: Notes past the one-hour mark land at the wrong position

**Type:** Bug · **Risk:** Low

## What is wrong

A note at `01:00:00:00` is stored at the same frame as a note at `00:01:00:00`. Any timecode of one hour or more gets the wrong frame number.

## How to reproduce

```
POST /notes  { "clip": "feature", "timecode": "01:00:00:00", "text": "Reel change" }
```

The response has `"frame": 1440`. At 24 frames a second, one hour is frame 86400.

## Files involved

- `src/timecode.ts`

## Done when

- `01:00:00:00` is frame 86400 and `02:30:15:12` is frame 216372, at 24 frames a second.
- Formatting a parsed timecode gives the same timecode back for values of one hour or more.
- Timecodes under one hour behave as before.
