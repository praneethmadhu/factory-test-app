import { describe, expect, it } from "vitest";
import {
  MAX_LIMIT,
  ValidationError,
  clipStats,
  paginate,
  parsePaging,
  sortNotes,
  validateNewNote,
  type Note,
} from "../src/notes";

function note(overrides: Partial<Note>): Note {
  return {
    id: "note_1",
    clip: "scene-01",
    timecode: "00:00:01:00",
    frame: 24,
    text: "Trim the head",
    author: "anonymous",
    resolved: false,
    createdAt: "2026-01-01T00:00:01.000Z",
    ...overrides,
  };
}

describe("validateNewNote", () => {
  it("accepts a complete note and works out the frame", () => {
    expect(validateNewNote({ clip: "scene-01", timecode: "00:00:02:00", text: "Too dark" })).toEqual({
      clip: "scene-01",
      timecode: "00:00:02:00",
      frame: 48,
      text: "Too dark",
      author: "anonymous",
    });
  });

  it("keeps the author when one is given", () => {
    const input = validateNewNote({ clip: "a", timecode: "00:00:00:00", text: "x", author: "Priya" });
    expect(input.author).toBe("Priya");
  });

  it("rejects missing fields", () => {
    expect(() => validateNewNote({ timecode: "00:00:00:00", text: "x" })).toThrow(ValidationError);
    expect(() => validateNewNote({ clip: "a", text: "x" })).toThrow(ValidationError);
    expect(() => validateNewNote({ clip: "a", timecode: "00:00:00:00", text: "  " })).toThrow(ValidationError);
  });

  it("rejects bodies that are not objects", () => {
    expect(() => validateNewNote("hello")).toThrow(ValidationError);
    expect(() => validateNewNote(null)).toThrow(ValidationError);
    expect(() => validateNewNote([])).toThrow(ValidationError);
  });

  it("rejects text that is too long", () => {
    const text = "x".repeat(2001);
    expect(() => validateNewNote({ clip: "a", timecode: "00:00:00:00", text })).toThrow(ValidationError);
  });
});

describe("sortNotes", () => {
  it("puts earlier timecodes first", () => {
    const sorted = sortNotes([
      note({ id: "c", timecode: "00:02:00:00", frame: 2880 }),
      note({ id: "a", timecode: "00:00:05:00", frame: 120 }),
      note({ id: "b", timecode: "00:01:00:00", frame: 1440 }),
    ]);
    expect(sorted.map((n) => n.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps creation order for notes at the same timecode", () => {
    const sorted = sortNotes([
      note({ id: "second", createdAt: "2026-01-01T00:00:02.000Z" }),
      note({ id: "first", createdAt: "2026-01-01T00:00:01.000Z" }),
    ]);
    expect(sorted.map((n) => n.id)).toEqual(["first", "second"]);
  });

  it("does not change the list it was given", () => {
    const original = [note({ id: "b", timecode: "00:00:09:00" }), note({ id: "a", timecode: "00:00:01:00" })];
    sortNotes(original);
    expect(original.map((n) => n.id)).toEqual(["b", "a"]);
  });
});

describe("parsePaging", () => {
  it("uses the defaults when nothing is given", () => {
    expect(parsePaging(new URLSearchParams(""))).toEqual({ limit: 50, offset: 0 });
  });

  it("reads limit and offset", () => {
    expect(parsePaging(new URLSearchParams("limit=10&offset=20"))).toEqual({ limit: 10, offset: 20 });
  });

  it("caps the limit", () => {
    expect(parsePaging(new URLSearchParams("limit=5000")).limit).toBe(MAX_LIMIT);
  });

  it("rejects values that are not whole numbers", () => {
    expect(() => parsePaging(new URLSearchParams("limit=ten"))).toThrow(ValidationError);
    expect(() => parsePaging(new URLSearchParams("offset=-1"))).toThrow(ValidationError);
    expect(() => parsePaging(new URLSearchParams("limit=0"))).toThrow(ValidationError);
  });
});

describe("paginate", () => {
  it("returns the first page", () => {
    expect(paginate([1, 2, 3, 4, 5], 2, 0)).toEqual([1, 2]);
  });

  it("returns everything when the limit is larger than the list", () => {
    expect(paginate([1, 2, 3], 50, 0)).toEqual([1, 2, 3]);
  });
});

describe("clipStats", () => {
  it("counts open and resolved notes", () => {
    const stats = clipStats("scene-01", [
      note({ id: "a", resolved: true }),
      note({ id: "b" }),
      note({ id: "c" }),
      note({ id: "d", resolved: true }),
    ]);
    expect(stats).toEqual({ clip: "scene-01", total: 4, open: 2, resolved: 2, percentResolved: 50 });
  });
});

describe("paginate past the first page", () => {
  it("returns a middle page", () => {
    expect(paginate([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
  });

  it("returns a short last page", () => {
    expect(paginate([1, 2, 3, 4, 5], 2, 4)).toEqual([5]);
  });
});
