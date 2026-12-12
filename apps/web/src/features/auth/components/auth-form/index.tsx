import { valibotResolver } from "@hookform/resolvers/valibot";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { type AuthMode, useAuthenticate } from "../../mutation/use-authenticate";
import { AuthFormSchema, type AuthFormValues } from "./schema";

const LABELS = {
  "sign-in": {
    submit: "サインイン",
    pending: "サインイン中...",
    error: "サインインに失敗しました。",
  },
  "sign-up": { submit: "登録する", pending: "登録中...", error: "アカウント登録に失敗しました。" },
} satisfies Record<AuthMode, Record<string, string>>;

export const AuthForm = ({ mode }: { mode: AuthMode }) => {
  const navigate = useNavigate();
  const { authenticate, isAuthenticating, error } = useAuthenticate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthFormValues>({
    resolver: valibotResolver(AuthFormSchema),
    defaultValues: { email: "", password: "" },
  });
  const labels = LABELS[mode];

  const onSubmit = handleSubmit(async (values) => {
    try {
      await authenticate({ mode, ...values });
      await navigate({ to: "/" });
    } catch {
      // 送信エラーは useAuthenticate が返す error で表示するため、ここでは握りつぶす
    }
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="auth-email">メールアドレス</Label>
        <Input
          id="auth-email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
        {errors.email && <p className="text-destructive text-sm">{errors.email.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="auth-password">パスワード</Label>
        <Input
          id="auth-password"
          type="password"
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          aria-invalid={!!errors.password}
          {...register("password")}
        />
        {errors.password && <p className="text-destructive text-sm">{errors.password.message}</p>}
      </div>

      {error && (
        <div role="alert" className="flex flex-col items-start gap-1">
          <p className="text-destructive">{labels.error}</p>
          <p className="text-muted-foreground text-sm">{error.message}</p>
        </div>
      )}

      <Button type="submit" disabled={isAuthenticating} className="self-start">
        {isAuthenticating ? labels.pending : labels.submit}
      </Button>
    </form>
  );
};
