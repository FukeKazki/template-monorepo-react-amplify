import { http, HttpResponse } from "msw";
import { BACKEND_URL, idFilter, pgrstJson } from "@/lib/msw/backend";
import { PRODUCT_EXAMPLES } from "./examples";

export const PRODUCTS_URL = `${BACKEND_URL}/rest/products`;

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// uuid として不正な id には、PostgreSQL のエラー（22P02）がそのまま返る
const invalidUuid = (id: string) =>
  HttpResponse.json(
    { code: "22P02", message: `invalid input syntax for type uuid: "${id}"` },
    { status: 400 },
  );

// 更新・削除は `select=id` を付けて呼ばれるため、対象の行の id を返す（0件でも成功になる）
const affectedIds = ({ request }: { request: Request }) => {
  const id = idFilter(request) ?? "";
  if (!UUID_PATTERN.test(id)) {
    return invalidUuid(id);
  }
  return pgrstJson(
    request,
    PRODUCT_EXAMPLES.filter((product) => product.id === id).map((product) => ({ id: product.id })),
  );
};

export const productHandlers = [
  http.get(PRODUCTS_URL, ({ request }) => {
    const id = idFilter(request);
    if (id === undefined) {
      return pgrstJson(request, PRODUCT_EXAMPLES);
    }
    if (!UUID_PATTERN.test(id)) {
      return invalidUuid(id);
    }
    return pgrstJson(
      request,
      PRODUCT_EXAMPLES.filter((product) => product.id === id),
    );
  }),
  http.post(PRODUCTS_URL, () => new HttpResponse(null, { status: 201 })),
  http.patch(PRODUCTS_URL, affectedIds),
  http.delete(PRODUCTS_URL, affectedIds),
];
