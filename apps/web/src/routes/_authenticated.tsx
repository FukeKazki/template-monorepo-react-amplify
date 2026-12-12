import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { backend } from "@/lib/amplify/client";

// この配下のルートはサインイン済みでないと開けない（データ自体は RLS が authenticated にしか返さない）
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    const { data } = await backend.auth.getSession();
    if (!data?.session) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <>
      <header className="flex justify-end p-4">
        <SignOutButton />
      </header>
      <Outlet />
    </>
  );
}
