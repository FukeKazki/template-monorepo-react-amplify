import { backend } from "@/lib/amplify/client";
import type { UpdateProductRequestDto } from "../dto/product";
import type { ProductId } from "../dto/product-id";
import { ProductNotFoundError, UpdateProductError } from "../error/product-errors";

export const updateProduct = async (
  id: ProductId,
  request: UpdateProductRequestDto,
): Promise<undefined | ProductNotFoundError | UpdateProductError> => {
  try {
    // 対象が0件でも Data API は成功を返すため、更新した行の id を受け取って有無を確かめる
    const { data, error } = await backend
      .from("products")
      .update({ name: request.name, price: request.price, image_url: request.imageUrl })
      .eq("id", id)
      .select("id");
    if (error) {
      // 22P02 は価格が整数でないときにも返るため、ここでは「見つからない」とみなさない
      return new UpdateProductError({ cause: error });
    }
    return data.length === 0 ? new ProductNotFoundError({ id }) : undefined;
  } catch (cause) {
    return new UpdateProductError({ cause });
  }
};
