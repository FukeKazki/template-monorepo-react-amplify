import { useMutation, useQueryClient } from "@tanstack/react-query";
import { TaggedError } from "better-result";
import { backend } from "@/lib/amplify/client";
import { PRODUCT_RECORD_COLUMNS, type ProductDetailRecord } from "../port/fetch-product-detail";

export class UpdateProductError extends TaggedError("UpdateProductError")<{
  cause?: unknown;
}> {}

const updateProductRecord = async ({ id, imageUrl, ...input }: ProductDetailRecord) => {
  const { data, error } = await backend
    .from("products")
    .update({ ...input, image_url: imageUrl })
    .eq("id", id)
    .select(PRODUCT_RECORD_COLUMNS)
    .single();
  if (error) {
    throw new UpdateProductError({ cause: error });
  }
  return data;
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  const {
    mutateAsync: updateProduct,
    isPending: isUpdatingProduct,
    error,
  } = useMutation<ProductDetailRecord, UpdateProductError, ProductDetailRecord>({
    mutationFn: updateProductRecord,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["productList"] });
      queryClient.invalidateQueries({ queryKey: ["productDetail", data.id] });
    },
  });

  return { updateProduct, isUpdatingProduct, error };
};
