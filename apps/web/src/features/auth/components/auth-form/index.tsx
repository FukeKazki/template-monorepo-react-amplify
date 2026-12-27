import { valibotResolver } from "@hookform/resolvers/valibot";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { AuthFormSchema, type AuthFormValues, type AuthMode } from "../../form-model/auth-form";
import { useAuthenticate } from "../../mutation/use-authenticate";
import { AuthFormPresentation } from "./presentation";

type AuthFormProps = {
  mode: AuthMode;
};

export const AuthForm = ({ mode }: AuthFormProps) => {
  const { authenticate, isAuthenticating, error: authenticateError } = useAuthenticate();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthFormValues>({
    resolver: valibotResolver(AuthFormSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await authenticate({ mode, values });
      await navigate({ to: "/" });
    } catch {
      // 送信エラーは useAuthenticate が返す error で表示するため、ここでは握りつぶす
    }
  });

  return (
    <AuthFormPresentation
      mode={mode}
      register={register}
      errors={errors}
      authenticateError={authenticateError}
      isAuthenticating={isAuthenticating}
      onSubmit={onSubmit}
    />
  );
};
