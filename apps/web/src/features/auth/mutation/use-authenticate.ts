import { useMutation } from "@tanstack/react-query";
import { TaggedError } from "better-result";
import { backend } from "@/lib/amplify/client";

export class AuthenticateError extends TaggedError("AuthenticateError")<{
  message: string;
  cause?: unknown;
}> {}

export type AuthMode = "sign-in" | "sign-up";

type AuthenticateInput = { mode: AuthMode; email: string; password: string };

const authenticate = async ({ mode, ...credentials }: AuthenticateInput) => {
  // サインアップは autoSignIn（既定で有効）によりそのままセッションが張られる
  const { error } =
    mode === "sign-in"
      ? await backend.auth.signIn.email(credentials)
      : await backend.auth.signUp.email(credentials);
  if (error) {
    // バックエンドの理由（例: Invalid email or password）をそのまま画面に出す
    throw new AuthenticateError({ message: error.message, cause: error });
  }
};

export const useAuthenticate = () => {
  const {
    mutateAsync,
    isPending: isAuthenticating,
    error,
  } = useMutation<void, AuthenticateError, AuthenticateInput>({ mutationFn: authenticate });

  return { authenticate: mutateAsync, isAuthenticating, error };
};
