import * as v from "valibot";
import { backend } from "@/lib/amplify/client";
import { type ProductDto, ProductListDtoSchema } from "../dto/product";
import { FetchProductListError, InvalidProductListError } from "../error/product-errors";
import { PRODUCT_COLUMNS } from "./product-columns";

export const fetchProductList = async (): Promise<
  ProductDto[] | InvalidProductListError | FetchProductListError
> => {
  try {
    const { data, error } = await backend.from("products").select(PRODUCT_COLUMNS);
    if (error) {
      return new FetchProductListError({ cause: error });
    }
    const json: v.InferInput<typeof ProductListDtoSchema> = data;
    const result = v.safeParse(ProductListDtoSchema, json);
    return result.success ? result.output : new InvalidProductListError({ issues: result.issues });
  } catch (cause) {
    return new FetchProductListError({ cause });
  }
};
