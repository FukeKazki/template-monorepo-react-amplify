import { useMutation, useQueryClient } from "@tanstack/react-query";
import { TaggedError } from "better-result";
import { backend } from "@/lib/amplify/client";
import { PRODUCT_RECORD_COLUMNS, type ProductDetailRecord } from "../port/fetch-product-detail";

export class CreateProductError extends TaggedError("CreateProductError")<{
  cause?: unknown;
}> {}

type CreateProductInput = Omit<ProductDetailRecord, "id">;

const insertProduct = async ({ imageUrl, ...input }: CreateProductInput) => {
  const { data, error } = await backend
    .from("products")
    .insert({ ...input, image_url: imageUrl })
    .select(PRODUCT_RECORD_COLUMNS)
    .single();
  if (error) {
    throw new CreateProductError({ cause: error });
  }
  return data;
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  const {
    mutateAsync: createProduct,
    isPending: isCreatingProduct,
    error,
  } = useMutation<ProductDetailRecord, CreateProductError, CreateProductInput>({
    mutationFn: insertProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["productList"] });
    },
  });

  return { createProduct, isCreatingProduct, error };
};
