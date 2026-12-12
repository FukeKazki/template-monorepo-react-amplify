import { backend } from "@/lib/amplify/client";
import { useResultQuery } from "@/lib/tanstack-query/use-result-query";
import {
  FetchProductDetailError,
  type FetchProductDetail,
  PRODUCT_RECORD_COLUMNS,
  ProductNotFoundError,
} from "../port/fetch-product-detail";
import { constructProductDetail, InvalidProductDetailError } from "../read-model/product-detail";
import type { ProductId } from "../read-model/product-id";

export const fetchProductDetail: FetchProductDetail = async (id) => {
  const { data, error } = await backend
    .from("products")
    .select(PRODUCT_RECORD_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  // 22P02: uuid として不正な id（URLの打ち間違いなど）。存在しない商品として扱う
  if (error && error.code !== "22P02") {
    return new FetchProductDetailError({ cause: error });
  }
  if (!data) {
    return new ProductNotFoundError({ id });
  }
  return data;
};

export const useProductDetail = (id: ProductId) => {
  const {
    data,
    error: queryError,
    isPending,
    refetch: refetchProductDetail,
  } = useResultQuery({
    queryKey: ["productDetail", id],
    queryFn: () => fetchProductDetail(id),
    retry: false,
  });

  if (queryError) {
    return {
      productDetail: undefined,
      error: queryError,
      isPending,
      refetchProductDetail,
    };
  }
  if (!data) {
    return {
      productDetail: undefined,
      error: undefined,
      isPending,
      refetchProductDetail,
    };
  }

  const productDetail = constructProductDetail(data);
  if (productDetail instanceof InvalidProductDetailError) {
    return {
      productDetail: undefined,
      error: productDetail,
      isPending,
      refetchProductDetail,
    };
  }

  return {
    productDetail,
    error: undefined,
    isPending,
    refetchProductDetail,
  };
};
