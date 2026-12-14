import { DEFAULT_FPS, parseTimecode } from "./timecode";

export interface Note {
  id: string;
  clip: string;
  /** The timecode as the reviewer typed it. */
  timecode: string;
  /** The same position as a frame count. */
  frame: number;
  text: string;
  author: string;
  resolved: boolean;
  createdAt: string;
}

export interface NoteInput {
  clip: string;
  timecode: string;
  frame: number;
  text: string;
  author: string;
}

export interface ClipStats {
  clip: string;
  total: number;
  open: number;
  resolved: number;
  percentResolved: number;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export const MAX_CLIP_LENGTH = 200;
export const MAX_TEXT_LENGTH = 2000;
export const MAX_AUTHOR_LENGTH = 80;
export const DEFAULT_LIMIT = 50;
export const MAX_LIMIT = 200;

function requireString(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ValidationError(`"${field}" is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new ValidationError(`"${field}" must be ${maxLength} characters or fewer`);
  }
  return trimmed;
}

/** Check the body of POST /notes and work out the frame position. */
export function validateNewNote(body: unknown, fps: number = DEFAULT_FPS): NoteInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  const fields = body as Record<string, unknown>;
  const clip = requireString(fields.clip, "clip", MAX_CLIP_LENGTH);
  const timecode = requireString(fields.timecode, "timecode", 11);
  const text = requireString(fields.text, "text", MAX_TEXT_LENGTH);
  const author =
    fields.author === undefined ? "anonymous" : requireString(fields.author, "author", MAX_AUTHOR_LENGTH);
  const frame = parseTimecode(timecode, fps);
  return { clip, timecode, frame, text, author };
}

/** Order notes by where they sit in the clip, earliest first. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort(
    (a, b) => a.timecode.localeCompare(b.timecode) || a.createdAt.localeCompare(b.createdAt),
  );
}

/** Read ?limit= and ?offset= from a query string. */
export function parsePaging(params: URLSearchParams): { limit: number; offset: number } {
  const limit = readWholeNumber(params.get("limit"), "limit", DEFAULT_LIMIT);
  const offset = readWholeNumber(params.get("offset"), "offset", 0);
  if (limit < 1) {
    throw new ValidationError('"limit" must be 1 or more');
  }
  return { limit: Math.min(limit, MAX_LIMIT), offset };
}

function readWholeNumber(raw: string | null, field: string, fallback: number): number {
  if (raw === null || raw === "") return fallback;
  if (!/^\d+$/.test(raw)) {
    throw new ValidationError(`"${field}" must be a whole number`);
  }
  return Number(raw);
}

/** Return one page of items. */
export function paginate<T>(items: T[], limit: number, offset: number): T[] {
  return items.slice(offset, offset + limit);
}

/** Count open and resolved notes for one clip. */
export function clipStats(clip: string, notes: Note[]): ClipStats {
  const total = notes.length;
  const resolved = notes.filter((note) => note.resolved).length;
  return {
    clip,
    total,
    open: total - resolved,
    resolved,
    percentResolved: Math.round((resolved / total) * 100),
  };
}
// Rehearsal follow-up: fix round 1 (review).
