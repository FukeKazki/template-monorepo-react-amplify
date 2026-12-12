import * as v from "valibot";

export const AuthFormSchema = v.object({
  email: v.pipe(
    v.string(),
    v.nonEmpty("メールアドレスを入力してください"),
    v.email("有効なメールアドレスを入力してください"),
  ),
  // バックエンドの既定（emailAndPassword.minPasswordLength = 8）に合わせる
  password: v.pipe(v.string(), v.minLength(8, "パスワードは8文字以上で入力してください")),
});

export type AuthFormValues = v.InferInput<typeof AuthFormSchema>;
