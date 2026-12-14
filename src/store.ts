import type { Note, NoteInput } from "./notes";

/** Where notes are kept. The Worker uses Neon; tests and local dev use memory. */
export interface NoteStore {
  create(input: NoteInput): Promise<Note>;
  get(id: string): Promise<Note | null>;
  listByClip(clip: string): Promise<Note[]>;
  update(id: string, changes: Record<string, unknown>): Promise<Note | null>;
  remove(id: string): Promise<boolean>;
}

export class MemoryNoteStore implements NoteStore {
  private notes = new Map<string, Note>();
  private counter = 0;

  async create(input: NoteInput): Promise<Note> {
    this.counter += 1;
    const note: Note = {
      id: `note_${this.counter}`,
      ...input,
      resolved: false,
      // Offset by the counter so notes made in the same millisecond keep their order.
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, this.counter)).toISOString(),
    };
    this.notes.set(note.id, note);
    return { ...note };
  }

  async get(id: string): Promise<Note | null> {
    const note = this.notes.get(id);
    return note ? { ...note } : null;
  }

  async listByClip(clip: string): Promise<Note[]> {
    return [...this.notes.values()].filter((note) => note.clip === clip).map((note) => ({ ...note }));
  }

  async update(id: string, changes: Record<string, unknown>): Promise<Note | null> {
    const note = this.notes.get(id);
    if (!note) return null;
    Object.assign(note, changes);
    return { ...note };
  }

  async remove(id: string): Promise<boolean> {
    return this.notes.delete(id);
  }
}
