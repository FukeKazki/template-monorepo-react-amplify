import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { Database } from "./database.types";

// Amplify Gen 3 の Data API（PostgREST互換）と認証（Better Auth）を1つにまとめたクライアント。
// 型は `pnpm gen:types` がローカルのDBスキーマから生成する database.types.ts から受け取る。
export const backend = createClient<Database>(
  import.meta.env.AMPLIFY_BACKEND_URL,
  import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  {
    // MSWがfetchをパッチする前にclientが生成されても最新のfetchを使うよう遅延解決する
    global: { fetch: (...args: Parameters<typeof fetch>) => globalThis.fetch(...args) },
  },
);
