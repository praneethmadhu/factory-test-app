/** Where attachments are kept. The Worker uses R2; tests and local dev use memory. */
export interface StoredFile {
  body: ArrayBuffer;
  contentType: string;
}

export interface FileStore {
  put(key: string, body: ArrayBuffer, contentType: string): Promise<void>;
  get(key: string): Promise<StoredFile | null>;
  /** Delete every file whose key starts with the prefix. Returns how many were deleted. */
  removePrefix(prefix: string): Promise<number>;
}

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_CONTENT_TYPES = ["image/png", "image/jpeg", "application/pdf", "text/plain"];

export function attachmentPrefix(noteId: string): string {
  return `attachments/${noteId}/`;
}

export function attachmentKey(noteId: string, filename: string): string {
  return `${attachmentPrefix(noteId)}${filename}`;
}

export class MemoryFileStore implements FileStore {
  private files = new Map<string, StoredFile>();

  async put(key: string, body: ArrayBuffer, contentType: string): Promise<void> {
    this.files.set(key, { body, contentType });
  }

  async get(key: string): Promise<StoredFile | null> {
    return this.files.get(key) ?? null;
  }

  async removePrefix(prefix: string): Promise<number> {
    let removed = 0;
    for (const key of [...this.files.keys()]) {
      if (key.startsWith(prefix)) {
        this.files.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  /** Test helper: every key currently stored. */
  keys(): string[] {
    return [...this.files.keys()];
  }
}

export class R2FileStore implements FileStore {
  constructor(private bucket: R2Bucket) {}

  async put(key: string, body: ArrayBuffer, contentType: string): Promise<void> {
    await this.bucket.put(key, body, { httpMetadata: { contentType } });
  }

  async get(key: string): Promise<StoredFile | null> {
    const object = await this.bucket.get(key);
    if (!object) return null;
    return {
      body: await object.arrayBuffer(),
      contentType: object.httpMetadata?.contentType ?? "application/octet-stream",
    };
  }

  async removePrefix(prefix: string): Promise<number> {
    let removed = 0;
    let cursor: string | undefined;
    do {
      const page = await this.bucket.list({ prefix, cursor });
      const keys = page.objects.map((object) => object.key);
      if (keys.length > 0) {
        await this.bucket.delete(keys);
        removed += keys.length;
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return removed;
  }
}
