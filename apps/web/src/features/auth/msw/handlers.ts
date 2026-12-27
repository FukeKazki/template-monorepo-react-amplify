import { http, HttpResponse } from "msw";
import { BACKEND_URL } from "@/lib/msw/backend";
import { USER_EXAMPLE } from "./examples";

export const AUTH_URL = `${BACKEND_URL}/auth`;

const base64url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

// サインイン済みとして振る舞う。SDK はリクエストのたびにセッションを確認し、Data API 用の JWT を取りに行く
export const authHandlers = [
  http.get(`${AUTH_URL}/get-session`, () =>
    HttpResponse.json({
      session: {
        id: "mock-session",
        token: "mock-session-token",
        userId: USER_EXAMPLE.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
      user: USER_EXAMPLE,
    }),
  ),
  // SDK は JWT の exp だけを読むので、署名なしの JWT で足りる
  http.get(`${AUTH_URL}/token`, () =>
    HttpResponse.json({
      token: `${base64url({ alg: "none" })}.${base64url({ sub: USER_EXAMPLE.id, exp: Math.floor(Date.now() / 1000) + 15 * 60 })}.mock`,
    }),
  ),
  http.post(`${AUTH_URL}/sign-out`, () => HttpResponse.json({ success: true })),
  http.post(`${AUTH_URL}/sign-in/email`, () =>
    HttpResponse.json({ token: "mock-session-token", user: USER_EXAMPLE }),
  ),
  http.post(`${AUTH_URL}/sign-up/email`, () =>
    HttpResponse.json({ token: "mock-session-token", user: USER_EXAMPLE }),
  ),
];
