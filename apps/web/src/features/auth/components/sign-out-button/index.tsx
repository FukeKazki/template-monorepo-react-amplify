import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { backend } from "@/lib/amplify/client";
import { Button } from "@/ui/button";

export const SignOutButton = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const signOut = async () => {
    await backend.auth.signOut();
    // 前のユーザーで取得したデータを次のユーザーに見せない
    queryClient.clear();
    await navigate({ to: "/sign-in" });
  };

  return (
    <Button variant="outline" onClick={signOut}>
      サインアウト
    </Button>
  );
};
