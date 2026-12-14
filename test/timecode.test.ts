import { describe, expect, it } from "vitest";
import { TimecodeError, formatTimecode, parseTimecode } from "../src/timecode";

describe("parseTimecode", () => {
  it("counts frames within the first second", () => {
    expect(parseTimecode("00:00:00:00")).toBe(0);
    expect(parseTimecode("00:00:00:23")).toBe(23);
  });

  it("counts seconds and minutes", () => {
    expect(parseTimecode("00:00:01:00")).toBe(24);
    expect(parseTimecode("00:01:00:12")).toBe(1452);
    expect(parseTimecode("00:10:00:00")).toBe(14400);
  });

  it("uses the frame rate it is given", () => {
    expect(parseTimecode("00:00:02:00", 30)).toBe(60);
  });

  it("ignores spaces around the timecode", () => {
    expect(parseTimecode("  00:00:01:00 ")).toBe(24);
  });

  it("rejects text that is not a timecode", () => {
    expect(() => parseTimecode("ten seconds in")).toThrow(TimecodeError);
    expect(() => parseTimecode("00:00:10")).toThrow(TimecodeError);
  });

  it("rejects out-of-range parts", () => {
    expect(() => parseTimecode("00:61:00:00")).toThrow(TimecodeError);
    expect(() => parseTimecode("00:00:61:00")).toThrow(TimecodeError);
    expect(() => parseTimecode("00:00:00:24")).toThrow(TimecodeError);
  });
});

describe("formatTimecode", () => {
  it("pads every part to two digits", () => {
    expect(formatTimecode(0)).toBe("00:00:00:00");
    expect(formatTimecode(1452)).toBe("00:01:00:12");
  });

  it("round-trips with parseTimecode", () => {
    for (const timecode of ["00:00:00:00", "00:00:59:23", "00:42:07:11"]) {
      expect(formatTimecode(parseTimecode(timecode))).toBe(timecode);
    }
  });

  it("rejects negative and fractional frame counts", () => {
    expect(() => formatTimecode(-1)).toThrow(TimecodeError);
    expect(() => formatTimecode(1.5)).toThrow(TimecodeError);
  });
});
