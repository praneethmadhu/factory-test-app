# FT-5: Oversized attachments get through when the upload does not declare its size

**Type:** Bug (security) · **Risk:** Needs approval

## What is wrong

Attachments are limited to 5 MB. The limit is only applied when the request declares its size. An upload that leaves the size out, or declares a smaller size than it sends, is stored whatever its real size.

## How to reproduce

1. Add a note.
2. `PUT /attachments/<note id>/big.png` with a 6 MB body, `content-type: image/png`, and no `content-length` header.

The response is 201 and the file is stored. It should be refused with 413.

## Files involved

- `src/app.ts`

## Done when

- An upload whose real size is over 5 MB is refused with 413 and nothing is stored, whatever size it declares.
- An upload of exactly 5 MB is accepted.
- Uploads that declare a size over 5 MB are still refused with 413.
