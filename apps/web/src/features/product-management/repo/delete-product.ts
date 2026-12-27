import { backend } from "@/lib/amplify/client";
import type { ProductId } from "../dto/product-id";
import { DeleteProductError, ProductNotFoundError } from "../error/product-errors";
import { isInvalidIdError } from "./postgrest-error";

export const deleteProduct = async (
  id: ProductId,
): Promise<undefined | ProductNotFoundError | DeleteProductError> => {
  try {
    // 対象が0件でも Data API は成功を返すため、削除した行の id を受け取って有無を確かめる
    const { data, error } = await backend.from("products").delete().eq("id", id).select("id");
    if (error) {
      return isInvalidIdError(error)
        ? new ProductNotFoundError({ id })
        : new DeleteProductError({ cause: error });
    }
    return data.length === 0 ? new ProductNotFoundError({ id }) : undefined;
  } catch (cause) {
    return new DeleteProductError({ cause });
  }
};
