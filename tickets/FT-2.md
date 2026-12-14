# FT-2: Notes are out of order when a timecode is typed without leading zeros

**Type:** Bug · **Risk:** Low

## What is wrong

The note list should run from the start of the clip to the end. When a reviewer types a timecode without leading zeros, such as `0:0:9:0`, that note is listed after later notes.

## How to reproduce

1. Add a note on clip `scene-01` at `00:00:10:00`.
2. Add a note on the same clip at `0:0:9:0`.
3. `GET /notes?clip=scene-01`

The 10-second note is listed first. The 9-second note should be first.

## Files involved

- `src/notes.ts`

## Done when

- Notes are listed by their position in the clip, however the timecode was typed.
- Notes at the same position stay in the order they were created.
- The timecode is still returned exactly as the reviewer typed it.
