import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthForm } from "@/features/auth/components/auth-form";

export const Route = createFileRoute("/sign-up")({
  component: SignUpPage,
});

function SignUpPage() {
  return (
    <main className="mx-auto flex max-w-sm flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">アカウント登録</h1>
      <AuthForm mode="sign-up" />
      <Link to="/sign-in" className="text-sm underline">
        サインインはこちら
      </Link>
    </main>
  );
}
