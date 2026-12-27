import { queryOptions, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { type ErrorOf, throwIfError } from "@/lib/better-result/throw-if-error";
import type { ProductDto } from "../dto/product";
import { productKeys } from "./product-keys";
import { type ProductListItem, toProductList } from "../read-model/product-list";
import { fetchProductList } from "../repo/fetch-product-list";

type ProductListError = ErrorOf<typeof fetchProductList>;

const productListQueryOptions = () =>
  queryOptions<ProductDto[], ProductListError, ProductDto[], ReturnType<typeof productKeys.list>>({
    queryKey: productKeys.list(),
    queryFn: async () => throwIfError(await fetchProductList()),
    // 一時的な失敗は SDK が再送する。ここでも再試行すると回数が掛け算になる
    retry: false,
  });

export const useProductList = (): UseQueryResult<ProductListItem[], ProductListError> =>
  useQuery({ ...productListQueryOptions(), select: toProductList });
