import * as v from "valibot";
import { backend } from "@/lib/amplify/client";
import { type ProductDto, ProductDtoSchema } from "../dto/product";
import type { ProductId } from "../dto/product-id";
import {
  FetchProductDetailError,
  InvalidProductDetailError,
  ProductNotFoundError,
} from "../error/product-errors";
import { isInvalidIdError } from "./postgrest-error";
import { PRODUCT_COLUMNS } from "./product-columns";

export const fetchProductDetail = async (
  id: ProductId,
): Promise<
  ProductDto | ProductNotFoundError | InvalidProductDetailError | FetchProductDetailError
> => {
  try {
    const { data, error } = await backend
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    if (error) {
      return isInvalidIdError(error)
        ? new ProductNotFoundError({ id })
        : new FetchProductDetailError({ cause: error });
    }
    if (!data) {
      return new ProductNotFoundError({ id });
    }
    const json: v.InferInput<typeof ProductDtoSchema> = data;
    const result = v.safeParse(ProductDtoSchema, json);
    return result.success
      ? result.output
      : new InvalidProductDetailError({ issues: result.issues });
  } catch (cause) {
    return new FetchProductDetailError({ cause });
  }
};
