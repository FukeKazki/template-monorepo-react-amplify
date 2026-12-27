import { queryOptions, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { type ErrorOf, throwIfError } from "@/lib/better-result/throw-if-error";
import type { ProductDto } from "../dto/product";
import type { ProductId } from "../dto/product-id";
import {
  type ProductEditFormValues,
  toProductEditFormValues,
} from "../form-model/product-edit-form";
import { productKeys } from "./product-keys";
import { type ProductDetail, toProductDetail } from "../read-model/product-detail";
import { fetchProductDetail } from "../repo/fetch-product-detail";

type ProductDetailError = ErrorOf<typeof fetchProductDetail>;

// 下のフックはすべてこのクエリを使い、キャッシュのDTOを共有する
const productDetailQueryOptions = (id: ProductId) =>
  queryOptions<ProductDto, ProductDetailError, ProductDto, ReturnType<typeof productKeys.detail>>({
    queryKey: productKeys.detail(id),
    queryFn: async () => throwIfError(await fetchProductDetail(id)),
    // 一時的な失敗は SDK が再送する。ここでも再試行すると回数が掛け算になる
    retry: false,
  });

export const useProductDetail = (
  id: ProductId,
): UseQueryResult<ProductDetail, ProductDetailError> =>
  useQuery({ ...productDetailQueryOptions(id), select: toProductDetail });

export const useProductEditFormValues = (
  id: ProductId,
): UseQueryResult<ProductEditFormValues, ProductDetailError> =>
  useQuery({
    ...productDetailQueryOptions(id),
    select: toProductEditFormValues,
  });
