import { useMutation, useQueryClient } from "@tanstack/react-query";
import { TaggedError } from "better-result";
import { backend } from "@/lib/amplify/client";

export class DeleteProductError extends TaggedError("DeleteProductError")<{
  cause?: unknown;
}> {}

type DeleteProductInput = { id: string };

const deleteProduct = async ({ id }: DeleteProductInput) => {
  const { error } = await backend.from("products").delete().eq("id", id);
  if (error) {
    throw new DeleteProductError({ cause: error });
  }
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  const {
    mutateAsync: deleteProduct_,
    isPending: isDeletingProduct,
    error,
  } = useMutation<void, DeleteProductError, DeleteProductInput>({
    mutationFn: deleteProduct,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["productList"] });
      queryClient.removeQueries({ queryKey: ["productDetail", variables.id] });
    },
  });

  return { deleteProduct: deleteProduct_, isDeletingProduct, error };
};
