import { Button } from "@/ui/button";
import type { SignOutError } from "../../error/auth-errors";

type SignOutButtonPresentationProps = {
  signOutError: SignOutError | null;
  isSigningOut: boolean;
  onSignOut: () => void;
};

export const SignOutButtonPresentation = ({
  signOutError,
  isSigningOut,
  onSignOut,
}: SignOutButtonPresentationProps) => (
  <div className="flex items-center gap-2">
    {signOutError && (
      <p role="alert" className="text-destructive text-sm">
        {signOutError.message}
      </p>
    )}
    <Button variant="outline" onClick={onSignOut} disabled={isSigningOut}>
      サインアウト
    </Button>
  </div>
);
