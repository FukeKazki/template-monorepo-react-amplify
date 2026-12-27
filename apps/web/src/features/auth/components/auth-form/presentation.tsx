import type { SubmitEventHandler } from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import type { SignInError, SignUpError } from "../../error/auth-errors";
import type { AuthFormValues, AuthMode } from "../../form-model/auth-form";

const LABELS = {
  "sign-in": { submit: "サインイン", pending: "サインイン中..." },
  "sign-up": { submit: "登録する", pending: "登録中..." },
} satisfies Record<AuthMode, Record<string, string>>;

type AuthFormPresentationProps = {
  mode: AuthMode;
  register: UseFormRegister<AuthFormValues>;
  errors: FieldErrors<AuthFormValues>;
  authenticateError: SignInError | SignUpError | null;
  isAuthenticating: boolean;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
};

export const AuthFormPresentation = ({
  mode,
  register,
  errors,
  authenticateError,
  isAuthenticating,
  onSubmit,
}: AuthFormPresentationProps) => {
  const labels = LABELS[mode];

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

      {authenticateError && (
        <div role="alert" className="flex flex-col items-start gap-1">
          <p className="text-destructive">{authenticateError.message}</p>
          {authenticateError.reason && (
            <p className="text-muted-foreground text-sm">{authenticateError.reason}</p>
          )}
        </div>
      )}

      <Button type="submit" disabled={isAuthenticating} className="self-start">
        {isAuthenticating ? labels.pending : labels.submit}
      </Button>
    </form>
  );
};
