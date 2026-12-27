import { useMutation } from "@tanstack/react-query";
import { type ErrorOf, throwIfError } from "@/lib/better-result/throw-if-error";
import {
  type AuthFormValues,
  type AuthMode,
  toCredentialsRequestDto,
} from "../form-model/auth-form";
import { signIn } from "../repo/sign-in";
import { signUp } from "../repo/sign-up";

type AuthenticateInput = { mode: AuthMode; values: AuthFormValues };

export const useAuthenticate = () => {
  const { mutateAsync, isPending, error } = useMutation<
    undefined,
    ErrorOf<typeof signIn> | ErrorOf<typeof signUp>,
    AuthenticateInput
  >({
    mutationFn: async ({ mode, values }) => {
      const request = toCredentialsRequestDto(values);
      return throwIfError(mode === "sign-in" ? await signIn(request) : await signUp(request));
    },
  });

  return { authenticate: mutateAsync, isAuthenticating: isPending, error };
};
