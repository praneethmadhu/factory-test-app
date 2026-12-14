import { neon } from "@neondatabase/serverless";
import type { Note, NoteInput } from "./notes";
import type { NoteStore } from "./store";

interface NoteRow {
  id: string;
  clip: string;
  timecode: string;
  frame: number;
  text: string;
  author: string;
  resolved: boolean;
  created_at: string | Date;
}

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    clip: row.clip,
    timecode: row.timecode,
    frame: Number(row.frame),
    text: row.text,
    author: row.author,
    resolved: row.resolved,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** Notes kept in Neon Postgres. See schema.sql for the table. */
export class NeonNoteStore implements NoteStore {
  private sql;

  constructor(databaseUrl: string) {
    this.sql = neon(databaseUrl);
  }

  async create(input: NoteInput): Promise<Note> {
    const rows = (await this.sql`
      INSERT INTO notes (clip, timecode, frame, text, author)
      VALUES (${input.clip}, ${input.timecode}, ${input.frame}, ${input.text}, ${input.author})
      RETURNING *
    `) as NoteRow[];
    return toNote(rows[0]!);
  }

  async get(id: string): Promise<Note | null> {
    const rows = (await this.sql`SELECT * FROM notes WHERE id = ${id}`) as NoteRow[];
    return rows[0] ? toNote(rows[0]) : null;
  }

  async listByClip(clip: string): Promise<Note[]> {
    const rows = (await this.sql`SELECT * FROM notes WHERE clip = ${clip}`) as NoteRow[];
    return rows.map(toNote);
  }

  async update(id: string, changes: Record<string, unknown>): Promise<Note | null> {
    const resolved = typeof changes.resolved === "boolean" ? changes.resolved : null;
    const rows = (await this.sql`
      UPDATE notes SET
        text = COALESCE(${optionalString(changes.text)}, text),
        clip = COALESCE(${optionalString(changes.clip)}, clip),
        author = COALESCE(${optionalString(changes.author)}, author),
        resolved = COALESCE(${resolved}, resolved)
      WHERE id = ${id}
      RETURNING *
    `) as NoteRow[];
    return rows[0] ? toNote(rows[0]) : null;
  }

  async remove(id: string): Promise<boolean> {
    const rows = (await this.sql`DELETE FROM notes WHERE id = ${id} RETURNING id`) as { id: string }[];
    return rows.length > 0;
  }
}
