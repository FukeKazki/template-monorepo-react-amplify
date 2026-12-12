import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthForm } from "@/features/auth/components/auth-form";

export const Route = createFileRoute("/sign-in")({
  component: SignInPage,
});

function SignInPage() {
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">サインイン</h1>
      <AuthForm mode="sign-in" />
      <Link to="/sign-up" className="text-sm underline">
        アカウントを作成する
      </Link>
    </main>
  );
}
