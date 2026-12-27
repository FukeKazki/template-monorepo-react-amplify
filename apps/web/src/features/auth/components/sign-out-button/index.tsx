import { useNavigate } from "@tanstack/react-router";
import { useSignOut } from "../../mutation/use-sign-out";
import { SignOutButtonPresentation } from "./presentation";

export const SignOutButton = () => {
  const { signOut, isSigningOut, error } = useSignOut();
  const navigate = useNavigate();

  const onSignOut = async () => {
    try {
      await signOut();
      await navigate({ to: "/sign-in" });
    } catch {
      // サインアウトのエラーは useSignOut が返す error で表示するため、ここでは握りつぶす
    }
  };

  return (
    <SignOutButtonPresentation
      signOutError={error}
      isSigningOut={isSigningOut}
      onSignOut={onSignOut}
    />
  );
};
