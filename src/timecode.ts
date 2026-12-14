// Timecodes are written HH:MM:SS:FF, where FF is a frame number within the second.

export const DEFAULT_FPS = 24;

const PATTERN = /^(\d{1,2}):(\d{1,2}):(\d{1,2}):(\d{1,2})$/;

export class TimecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimecodeError";
  }
}

/** Turn "HH:MM:SS:FF" into a frame count from the start of the clip. */
export function parseTimecode(timecode: string, fps: number = DEFAULT_FPS): number {
  const match = PATTERN.exec(timecode.trim());
  if (!match) {
    throw new TimecodeError(`Timecode must look like HH:MM:SS:FF, got "${timecode}"`);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const frames = Number(match[4]);
  if (minutes > 59 || seconds > 59) {
    throw new TimecodeError(`Minutes and seconds must be below 60 in "${timecode}"`);
  }
  if (frames >= fps) {
    throw new TimecodeError(`Frame number must be below ${fps} in "${timecode}"`);
  }
  return (hours * 60 + minutes * 60 + seconds) * fps + frames;
}

/** Turn a frame count back into a zero-padded "HH:MM:SS:FF". */
export function formatTimecode(frame: number, fps: number = DEFAULT_FPS): string {
  if (!Number.isInteger(frame) || frame < 0) {
    throw new TimecodeError(`Frame count must be a whole number of 0 or more, got ${frame}`);
  }
  const frames = frame % fps;
  const totalSeconds = Math.floor(frame / fps);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  return [hours, minutes, seconds, frames].map((part) => String(part).padStart(2, "0")).join(":");
}
