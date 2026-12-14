-- Clip Notes schema. Apply to the test app's own Neon project:
--   psql "$DATABASE_URL" -f schema.sql

CREATE TABLE IF NOT EXISTS notes (
  id          text PRIMARY KEY DEFAULT ('note_' || replace(gen_random_uuid()::text, '-', '')),
  clip        text NOT NULL,
  timecode    text NOT NULL,
  frame       integer NOT NULL CHECK (frame >= 0),
  text        text NOT NULL,
  author      text NOT NULL DEFAULT 'anonymous',
  resolved    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notes_clip_idx ON notes (clip);
