import * as v from "valibot";
import type { CredentialsRequestDto } from "../dto/credentials";

export type AuthMode = "sign-in" | "sign-up";

export type AuthFormValues = {
  email: string;
  password: string;
};

export const AuthFormSchema = v.object({
  email: v.pipe(
    v.string(),
    v.nonEmpty("メールアドレスを入力してください"),
    v.email("有効なメールアドレスを入力してください"),
  ),
  // バックエンドの既定（emailAndPassword.minPasswordLength = 8）に合わせる
  password: v.pipe(v.string(), v.minLength(8, "パスワードは8文字以上で入力してください")),
}) satisfies v.GenericSchema<AuthFormValues>;

export const toCredentialsRequestDto = (values: AuthFormValues): CredentialsRequestDto => ({
  email: values.email,
  password: values.password,
});
