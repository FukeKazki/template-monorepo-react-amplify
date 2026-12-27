import { http, HttpResponse } from "msw";
import * as v from "valibot";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "@/lib/msw/node";
import { ProductIdSchema } from "../dto/product-id";
import {
  CreateProductError,
  DeleteProductError,
  FetchProductDetailError,
  FetchProductListError,
  InvalidProductDetailError,
  InvalidProductListError,
  ProductNotFoundError,
  UpdateProductError,
} from "../error/product-errors";
import { PRODUCT_EXAMPLES } from "../msw/examples";
import { PRODUCTS_URL } from "../msw/handlers";
import { createProduct } from "./create-product";
import { deleteProduct } from "./delete-product";
import { fetchProductDetail } from "./fetch-product-detail";
import { fetchProductList } from "./fetch-product-list";
import { updateProduct } from "./update-product";

const id = v.parse(ProductIdSchema, PRODUCT_EXAMPLES[0]!.id);
const unknownId = v.parse(ProductIdSchema, "00000000-0000-4000-8000-999999999999");
const malformedId = v.parse(ProductIdSchema, "not-a-uuid");
const request = { name: "新商品", price: 1000, imageUrl: "https://example.com/new.jpg" };
const invalidProduct = { ...PRODUCT_EXAMPLES[0]!, imageUrl: "invalid-url" };

const operations = [
  {
    name: "fetchProductList",
    method: "get",
    run: () => fetchProductList(),
    expected: PRODUCT_EXAMPLES,
    failure: FetchProductListError,
    invalidBody: [PRODUCT_EXAMPLES[0]!, invalidProduct],
    invalid: InvalidProductListError,
  },
  {
    name: "fetchProductDetail",
    method: "get",
    run: () => fetchProductDetail(id),
    expected: PRODUCT_EXAMPLES[0],
    failure: FetchProductDetailError,
    invalidBody: [invalidProduct],
    invalid: InvalidProductDetailError,
  },
  {
    name: "createProduct",
    method: "post",
    run: () => createProduct(request),
    expected: undefined,
    failure: CreateProductError,
  },
  {
    name: "updateProduct",
    method: "patch",
    run: () => updateProduct(id, request),
    expected: undefined,
    failure: UpdateProductError,
  },
  {
    name: "deleteProduct",
    method: "delete",
    run: () => deleteProduct(id),
    expected: undefined,
    failure: DeleteProductError,
  },
] as const;

afterEach(() => {
  vi.useRealTimers();
});

// SDK は取得の通信エラーを間隔を空けて再送するため、待ち時間を早送りする
const runWithoutWaiting = async <TResult>(run: () => Promise<TResult>): Promise<TResult> => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  let isSettled = false;
  const result = run().finally(() => {
    isSettled = true;
  });
  while (!isSettled) {
    await vi.advanceTimersByTimeAsync(500);
  }
  return result;
};

describe.each(operations)("$name", ({ method, run, expected, failure, ...rest }) => {
  it("成功したら結果を返す", async () => {
    expect(await run()).toEqual(expected);
  });

  it("500なら失敗のエラーを返す", async () => {
    const body = { code: "XX000", message: "Internal Server Error" };
    server.use(http[method](PRODUCTS_URL, () => HttpResponse.json(body, { status: 500 })));

    const result = await run();

    expect(result).toBeInstanceOf(failure);
    expect(result).toMatchObject({ cause: body });
  });

  it("通信に失敗したら、throwせず失敗のエラーを返す", async () => {
    server.use(http[method](PRODUCTS_URL, () => HttpResponse.error()));

    expect(await runWithoutWaiting<unknown>(run)).toBeInstanceOf(failure);
  });

  // レスポンスの本文を使わない登録・更新・削除は対象外
  if ("invalid" in rest) {
    it("レスポンスの形が不正ならエラーを返す", async () => {
      server.use(http[method](PRODUCTS_URL, () => HttpResponse.json(rest.invalidBody)));

      expect(await run()).toBeInstanceOf(rest.invalid);
    });
  }
});

describe.each([
  { name: "createProduct", method: "post", run: () => createProduct(request) },
  { name: "updateProduct", method: "patch", run: () => updateProduct(id, request) },
] as const)("$name の送信", ({ method, run }) => {
  it("リクエストのDTOを、DBの列名に詰め替えて送る", async () => {
    let sent: unknown;
    server.use(
      http[method](PRODUCTS_URL, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json([{ id }]);
      }),
    );

    expect(await run()).toBeUndefined();
    expect(sent).toEqual({
      name: "新商品",
      price: 1000,
      image_url: "https://example.com/new.jpg",
    });
  });
});

describe.each([
  { name: "更新", method: "patch", run: () => updateProduct(id, request) },
  { name: "削除", method: "delete", run: () => deleteProduct(id) },
] as const)("$name の対象", ({ method, run }) => {
  it("指定した商品だけに絞る", async () => {
    let filter: string | null = null;
    server.use(
      http[method](PRODUCTS_URL, ({ request }) => {
        filter = new URL(request.url).searchParams.get("id");
        return HttpResponse.json([{ id }]);
      }),
    );

    await run();

    expect(filter).toBe(`eq.${id}`);
  });
});

describe("存在しない商品", () => {
  it.each([
    ["fetchProductDetail", "存在しないid", unknownId, () => fetchProductDetail(unknownId)],
    ["updateProduct", "存在しないid", unknownId, () => updateProduct(unknownId, request)],
    ["deleteProduct", "存在しないid", unknownId, () => deleteProduct(unknownId)],
    ["fetchProductDetail", "uuidでないid", malformedId, () => fetchProductDetail(malformedId)],
    ["deleteProduct", "uuidでないid", malformedId, () => deleteProduct(malformedId)],
  ])("%s は%sでProductNotFoundErrorを返す", async (_name, _reason, targetId, run) => {
    const result = await run();

    expect(result).toBeInstanceOf(ProductNotFoundError);
    expect(result).toMatchObject({ id: targetId });
  });
});
