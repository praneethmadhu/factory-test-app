import { handleRequest, type AppDeps } from "./app";
import { MemoryFileStore, R2FileStore } from "./files";
import { MemoryNoteStore } from "./store";
import { NeonNoteStore } from "./store-neon";

export interface Env {
  /** Neon connection string. Set with `wrangler secret put DATABASE_URL`. */
  DATABASE_URL?: string;
  /** R2 bucket for attachments. */
  FILES?: R2Bucket;
  /** Set to "1" to keep everything in memory, for local dev and browser tests. */
  MEMORY_MODE?: string;
}

// Memory mode keeps its data for as long as this Worker instance lives.
const memoryDeps: AppDeps = { notes: new MemoryNoteStore(), files: new MemoryFileStore() };

function depsFor(env: Env): AppDeps {
  if (env.MEMORY_MODE === "1") return memoryDeps;
  if (!env.DATABASE_URL || !env.FILES) {
    throw new Error("DATABASE_URL and the FILES bucket must be configured, or set MEMORY_MODE=1");
  }
  return { notes: new NeonNoteStore(env.DATABASE_URL), files: new R2FileStore(env.FILES) };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, depsFor(env));
  },
};
