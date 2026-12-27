import { HttpResponse } from "msw";

// unit テスト・Storybook では vite.config.ts がダミーの URL を注入する
export const BACKEND_URL = import.meta.env.AMPLIFY_BACKEND_URL;

// PostgREST の `?id=eq.<id>` フィルタから id を取り出す
export const idFilter = (request: Request): string | undefined =>
  new URL(request.url).searchParams.get("id")?.replace(/^eq\./, "");

// PostgREST は .single() / .maybeSingle() の要求（Accept: vnd.pgrst.object）に1件ちょうどでないと 406 を返す
export const pgrstJson = (request: Request, rows: readonly object[], status = 200) => {
  if (!request.headers.get("accept")?.includes("vnd.pgrst.object")) {
    return HttpResponse.json(rows, { status });
  }
  if (rows.length !== 1) {
    return HttpResponse.json(
      { code: "PGRST116", message: "Cannot coerce the result to a single JSON object" },
      { status: 406 },
    );
  }
  return HttpResponse.json(rows[0], { status });
};
