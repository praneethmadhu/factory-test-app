import { beforeEach, describe, expect, it } from "vitest";
import { handleRequest, type AppDeps } from "../src/app";
import { MemoryFileStore } from "../src/files";
import { MemoryNoteStore } from "../src/store";

const BASE = "https://clipnotes.test";

let deps: AppDeps;

beforeEach(() => {
  deps = { notes: new MemoryNoteStore(), files: new MemoryFileStore() };
});

function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const init: RequestInit = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
    (init.headers as Record<string, string>)["content-type"] = "application/json";
  }
  return handleRequest(new Request(BASE + path, init), deps);
}

async function addNote(timecode: string, text = "A note", clip = "scene-01") {
  const res = await call("POST", "/notes", { clip, timecode, text });
  expect(res.status).toBe(201);
  return (await res.json()) as { id: string; clip: string; timecode: string; resolved: boolean };
}

describe("basics", () => {
  it("serves the page", async () => {
    const res = await call("GET", "/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(await res.text()).toContain("Clip Notes");
  });

  it("reports health", async () => {
    const res = await call("GET", "/health");
    expect(await res.json()).toEqual({ ok: true });
  });

  it("answers 404 for unknown paths", async () => {
    expect((await call("GET", "/nope")).status).toBe(404);
  });
});

describe("notes", () => {
  it("creates a note and lists it", async () => {
    const created = await addNote("00:00:10:00", "Cut here");
    const res = await call("GET", "/notes?clip=scene-01");
    const data = (await res.json()) as { total: number; notes: { id: string; text: string }[] };
    expect(data.total).toBe(1);
    expect(data.notes[0]).toMatchObject({ id: created.id, text: "Cut here" });
  });

  it("only lists notes for the clip that was asked for", async () => {
    await addNote("00:00:01:00", "one", "scene-01");
    await addNote("00:00:01:00", "two", "scene-02");
    const data = (await (await call("GET", "/notes?clip=scene-02")).json()) as { notes: { text: string }[] };
    expect(data.notes.map((n) => n.text)).toEqual(["two"]);
  });

  it("lists notes in timecode order", async () => {
    await addNote("00:00:30:00", "late");
    await addNote("00:00:05:00", "early");
    const data = (await (await call("GET", "/notes?clip=scene-01")).json()) as { notes: { text: string }[] };
    expect(data.notes.map((n) => n.text)).toEqual(["early", "late"]);
  });

  it("honours the limit", async () => {
    await addNote("00:00:01:00", "one");
    await addNote("00:00:02:00", "two");
    await addNote("00:00:03:00", "three");
    const data = (await (await call("GET", "/notes?clip=scene-01&limit=2")).json()) as {
      total: number;
      notes: { text: string }[];
    };
    expect(data.total).toBe(3);
    expect(data.notes.map((n) => n.text)).toEqual(["one", "two"]);
  });

  it("rejects a bad timecode with a 400", async () => {
    const res = await call("POST", "/notes", { clip: "scene-01", timecode: "soon", text: "x" });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain("HH:MM:SS:FF");
  });

  it("requires a clip when listing", async () => {
    expect((await call("GET", "/notes")).status).toBe(400);
  });

  it("marks a note resolved", async () => {
    const created = await addNote("00:00:10:00");
    const res = await call("PATCH", `/notes/${created.id}`, { resolved: true });
    expect(res.status).toBe(200);
    expect(((await res.json()) as { resolved: boolean }).resolved).toBe(true);
  });

  it("answers 404 when updating a note that does not exist", async () => {
    expect((await call("PATCH", "/notes/missing", { resolved: true })).status).toBe(404);
  });

  it("deletes a note", async () => {
    const created = await addNote("00:00:10:00");
    expect((await call("DELETE", `/notes/${created.id}`)).status).toBe(204);
    expect((await call("DELETE", `/notes/${created.id}`)).status).toBe(404);
  });
});

describe("stats", () => {
  it("counts open and resolved notes for a clip", async () => {
    const first = await addNote("00:00:01:00");
    await addNote("00:00:02:00");
    await call("PATCH", `/notes/${first.id}`, { resolved: true });
    const stats = await (await call("GET", "/stats?clip=scene-01")).json();
    expect(stats).toEqual({ clip: "scene-01", total: 2, open: 1, resolved: 1, percentResolved: 50 });
  });
});

describe("attachments", () => {
  function upload(noteId: string, filename: string, bytes: Uint8Array, contentType = "image/png") {
    return handleRequest(
      new Request(`${BASE}/attachments/${noteId}/${filename}`, {
        method: "PUT",
        headers: { "content-type": contentType, "content-length": String(bytes.byteLength) },
        body: bytes,
      }),
      deps,
    );
  }

  it("stores an attachment and serves it back", async () => {
    const created = await addNote("00:00:10:00");
    const bytes = new Uint8Array([1, 2, 3, 4]);
    expect((await upload(created.id, "frame.png", bytes)).status).toBe(201);
    const res = await call("GET", `/attachments/${created.id}/frame.png`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
  });

  it("refuses attachments for a note that does not exist", async () => {
    expect((await upload("missing", "frame.png", new Uint8Array([1]))).status).toBe(404);
  });

  it("refuses file types that are not allowed", async () => {
    const created = await addNote("00:00:10:00");
    const res = await upload(created.id, "run.sh", new Uint8Array([1]), "application/x-sh");
    expect(res.status).toBe(415);
  });

  it("refuses an upload that declares itself too large", async () => {
    const created = await addNote("00:00:10:00");
    const res = await handleRequest(
      new Request(`${BASE}/attachments/${created.id}/big.png`, {
        method: "PUT",
        headers: { "content-type": "image/png", "content-length": String(6 * 1024 * 1024) },
        body: new Uint8Array([1]),
      }),
      deps,
    );
    expect(res.status).toBe(413);
  });

  it("removes a note's attachments when the note is deleted", async () => {
    const created = await addNote("00:00:10:00");
    await upload(created.id, "frame.png", new Uint8Array([1, 2]));
    await call("DELETE", `/notes/${created.id}`);
    expect((await call("GET", `/attachments/${created.id}/frame.png`)).status).toBe(404);
  });
});
