import {
  ALLOWED_CONTENT_TYPES,
  MAX_ATTACHMENT_BYTES,
  attachmentKey,
  attachmentPrefix,
  type FileStore,
} from "./files";
import { ValidationError, clipStats, paginate, parsePaging, sortNotes, validateNewNote } from "./notes";
import { PAGE_HTML } from "./page";
import type { NoteStore } from "./store";
import { TimecodeError } from "./timecode";

export interface AppDeps {
  notes: NoteStore;
  files: FileStore;
}

function json(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function fail(status: number, message: string): Response {
  return json(status, { error: message });
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
}

function requireClip(url: URL): string {
  const clip = url.searchParams.get("clip");
  if (!clip) throw new ValidationError('"clip" query parameter is required');
  return clip;
}

/** Handle one request. Everything the app does goes through here. */
export async function handleRequest(request: Request, deps: AppDeps): Promise<Response> {
  try {
    return await route(request, deps);
  } catch (error) {
    if (error instanceof ValidationError || error instanceof TimecodeError) {
      return fail(400, error.message);
    }
    console.error(error);
    return fail(500, "Something went wrong");
  }
}

async function route(request: Request, deps: AppDeps): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (parts.length === 0 && method === "GET") {
    return new Response(PAGE_HTML, { headers: { "content-type": "text/html; charset=utf-8" } });
  }

  if (parts[0] === "health" && parts.length === 1 && method === "GET") {
    return json(200, { ok: true });
  }

  if (parts[0] === "notes" && parts.length === 1) {
    if (method === "POST") return createNote(request, deps);
    if (method === "GET") return listNotes(url, deps);
    return fail(405, "Method not allowed");
  }

  if (parts[0] === "notes" && parts.length === 2) {
    const id = parts[1]!;
    if (method === "PATCH") return updateNote(request, id, deps);
    if (method === "DELETE") return deleteNote(id, deps);
    return fail(405, "Method not allowed");
  }

  if (parts[0] === "stats" && parts.length === 1 && method === "GET") {
    const clip = requireClip(url);
    return json(200, clipStats(clip, await deps.notes.listByClip(clip)));
  }

  if (parts[0] === "attachments" && parts.length === 3) {
    const noteId = parts[1]!;
    const filename = parts[2]!;
    if (method === "PUT") return putAttachment(request, noteId, filename, deps);
    if (method === "GET") return getAttachment(noteId, filename, deps);
    return fail(405, "Method not allowed");
  }

  return fail(404, "Not found");
}

async function createNote(request: Request, deps: AppDeps): Promise<Response> {
  const input = validateNewNote(await readJson(request));
  const note = await deps.notes.create(input);
  return json(201, note);
}

async function listNotes(url: URL, deps: AppDeps): Promise<Response> {
  const clip = requireClip(url);
  const { limit, offset } = parsePaging(url.searchParams);
  const all = sortNotes(await deps.notes.listByClip(clip));
  return json(200, { total: all.length, limit, offset, notes: paginate(all, limit, offset) });
}

async function updateNote(request: Request, id: string, deps: AppDeps): Promise<Response> {
  const body = await readJson(request);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  const note = await deps.notes.update(id, body as Record<string, unknown>);
  return note ? json(200, note) : fail(404, "Note not found");
}

async function deleteNote(id: string, deps: AppDeps): Promise<Response> {
  const removed = await deps.notes.remove(id);
  if (!removed) return fail(404, "Note not found");
  await deps.files.removePrefix(attachmentPrefix(id));
  return new Response(null, { status: 204 });
}

async function putAttachment(
  request: Request,
  noteId: string,
  filename: string,
  deps: AppDeps,
): Promise<Response> {
  const note = await deps.notes.get(noteId);
  if (!note) return fail(404, "Note not found");

  const contentType = (request.headers.get("content-type") ?? "").split(";")[0]!.trim();
  if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
    return fail(415, `Attachments must be one of: ${ALLOWED_CONTENT_TYPES.join(", ")}`);
  }

  const declaredSize = Number(request.headers.get("content-length"));
  if (declaredSize > MAX_ATTACHMENT_BYTES) {
    return fail(413, `Attachments must be ${MAX_ATTACHMENT_BYTES} bytes or smaller`);
  }

  const body = await request.arrayBuffer();
  if (body.byteLength === 0) {
    throw new ValidationError("Attachment is empty");
  }
  await deps.files.put(attachmentKey(noteId, filename), body, contentType);
  return json(201, { noteId, filename, bytes: body.byteLength });
}

async function getAttachment(noteId: string, filename: string, deps: AppDeps): Promise<Response> {
  const file = await deps.files.get(attachmentKey(noteId, filename));
  if (!file) return fail(404, "Attachment not found");
  return new Response(file.body, { headers: { "content-type": file.contentType } });
}
