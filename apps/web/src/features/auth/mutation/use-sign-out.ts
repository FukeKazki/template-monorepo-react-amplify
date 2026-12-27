import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ErrorOf, throwIfError } from "@/lib/better-result/throw-if-error";
import { signOut } from "../repo/sign-out";

export const useSignOut = () => {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, error } = useMutation<undefined, ErrorOf<typeof signOut>, void>({
    mutationFn: async () => throwIfError(await signOut()),
    onSuccess: () => {
      // 前のユーザーで取得したデータを次のユーザーに見せない
      queryClient.clear();
    },
  });

  return { signOut: mutateAsync, isSigningOut: isPending, error };
};
