import { TaggedError } from "better-result";

export class FetchProductDetailError extends TaggedError("FetchProductDetailError")<{
  cause?: unknown;
}> {}

export class ProductNotFoundError extends TaggedError("ProductNotFoundError")<{
  id: string;
}> {}

export type ProductDetailRecord = { id: string; name: string; price: number; imageUrl: string };

// Data API で select する列。DB の image_url を imageUrl に別名で受ける
export const PRODUCT_RECORD_COLUMNS = "id, name, price, imageUrl:image_url";

export type FetchProductDetail = (
  id: string,
) => Promise<ProductDetailRecord | ProductNotFoundError | FetchProductDetailError>;
