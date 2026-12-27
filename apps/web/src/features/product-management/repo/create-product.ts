import { backend } from "@/lib/amplify/client";
import type { CreateProductRequestDto } from "../dto/product";
import { CreateProductError } from "../error/product-errors";

export const createProduct = async (
  request: CreateProductRequestDto,
): Promise<undefined | CreateProductError> => {
  try {
    // 登録した行は使わないため、select を付けずに成否だけを受け取る
    const { error } = await backend.from("products").insert({
      name: request.name,
      price: request.price,
      image_url: request.imageUrl,
    });
    return error ? new CreateProductError({ cause: error }) : undefined;
  } catch (cause) {
    return new CreateProductError({ cause });
  }
};
