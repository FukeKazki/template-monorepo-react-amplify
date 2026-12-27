import { TaggedError } from "better-result";

// reason はバックエンドが返した理由（例: Invalid email or password）。message に添えて画面に出す
export class SignInError extends TaggedError("SignInError")<{
  reason?: string | undefined;
  cause?: unknown;
}> {
  override readonly message = "サインインに失敗しました。";
}

export class SignUpError extends TaggedError("SignUpError")<{
  reason?: string | undefined;
  cause?: unknown;
}> {
  override readonly message = "アカウント登録に失敗しました。";
}

export class SignOutError extends TaggedError("SignOutError")<{
  cause?: unknown;
}> {
  override readonly message = "サインアウトに失敗しました。";
}
