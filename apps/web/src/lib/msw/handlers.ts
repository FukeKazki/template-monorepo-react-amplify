import { http, HttpResponse } from "msw";
import type { ProductDetailRecord } from "@/features/product-management/port/fetch-product-detail";

// unit テスト・Storybook では vite.config.ts がダミーの URL を注入する
const backendUrl = import.meta.env.AMPLIFY_BACKEND_URL;
export const productsUrl = `${backendUrl}/rest/products`;

// レスポンスの形はアプリが select する列（PRODUCT_RECORD_COLUMNS）に揃える
export const defaultProducts: ProductDetailRecord[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "ワイヤレスマウス",
    price: 2980,
    imageUrl: "https://picsum.photos/seed/mouse/100",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "メカニカルキーボード",
    price: 12800,
    imageUrl: "https://picsum.photos/seed/keyboard/100",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "USB-Cハブ",
    price: 4500,
    imageUrl: "https://picsum.photos/seed/hub/100",
  },
];

type ProductRow = { name: string; price: number; image_url: string };

// PostgREST の `?id=eq.<id>` フィルタから id を取り出す
const idFilter = (request: Request) =>
  new URL(request.url).searchParams.get("id")?.replace(/^eq\./, "");

// PostgREST は .single() / .maybeSingle() の要求（Accept: vnd.pgrst.object）に1件ちょうどでないと 406 を返す
export const pgrstJson = (request: Request, rows: ProductDetailRecord[], status = 200) => {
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

const base64url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

const mockUser = { id: "mock-user", email: "user@example.com" };

export const handlers = [
  // サインイン済みとして振る舞う。SDK はリクエストのたびにセッションを確認し、Data API 用の JWT を取りに行く
  http.get(`${backendUrl}/auth/get-session`, () =>
    HttpResponse.json({
      session: {
        id: "mock-session",
        token: "mock-session-token",
        userId: mockUser.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
      user: mockUser,
    }),
  ),
  // SDK は JWT の exp だけを読むので、署名なしの JWT で足りる
  http.get(`${backendUrl}/auth/token`, () =>
    HttpResponse.json({
      token: `${base64url({ alg: "none" })}.${base64url({ sub: mockUser.id, exp: Math.floor(Date.now() / 1000) + 15 * 60 })}.mock`,
    }),
  ),
  http.post(`${backendUrl}/auth/sign-out`, () => HttpResponse.json({ success: true })),
  http.post(`${backendUrl}/auth/sign-in/email`, () =>
    HttpResponse.json({ token: "mock-session-token", user: mockUser }),
  ),
  http.post(`${backendUrl}/auth/sign-up/email`, () =>
    HttpResponse.json({ token: "mock-session-token", user: mockUser }),
  ),
  http.get(productsUrl, ({ request }) => {
    const id = idFilter(request);
    return pgrstJson(
      request,
      id ? defaultProducts.filter((product) => product.id === id) : defaultProducts,
    );
  }),
  http.post(productsUrl, async ({ request }) => {
    const { image_url, ...rest } = (await request.json()) as ProductRow;
    return pgrstJson(request, [{ id: crypto.randomUUID(), ...rest, imageUrl: image_url }], 201);
  }),
  http.patch(productsUrl, async ({ request }) => {
    const product = defaultProducts.find(({ id }) => id === idFilter(request));
    const { image_url, ...rest } = (await request.json()) as Partial<ProductRow>;
    return pgrstJson(
      request,
      product ? [{ ...product, ...rest, ...(image_url && { imageUrl: image_url }) }] : [],
    );
  }),
  http.delete(productsUrl, () => new HttpResponse(null, { status: 204 })),
];
