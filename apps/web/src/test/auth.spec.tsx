// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";
import { AUTH_URL } from "@/features/auth/msw/handlers";
import { PRODUCT_EXAMPLES } from "@/features/product-management/msw/examples";
import { server } from "@/lib/msw/node";
import { routeTree } from "@/routeTree.gen";

const productName = PRODUCT_EXAMPLES[0]!.name;

const openApp = (path = "/") => {
  const queryClient = new QueryClient();
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { queryClient, router };
};

beforeEach(() => {
  // jsdomに無いscrollToを、画面遷移時にTanStack Routerが呼ぶ
  vi.stubGlobal("scrollTo", vi.fn());
});

it("未サインインで商品の画面を開くと、サインイン画面に移る", async () => {
  server.use(http.get(`${AUTH_URL}/get-session`, () => HttpResponse.json(null)));
  const { router } = openApp(`/products/${PRODUCT_EXAMPLES[0]!.id}`);

  await expect(screen.findByRole("heading", { name: "サインイン" })).resolves.toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/sign-in");
});

it("サインインすると、商品一覧に移る", async () => {
  openApp("/sign-in");

  await userEvent.type(await screen.findByLabelText("メールアドレス"), "user@example.com");
  await userEvent.type(screen.getByLabelText("パスワード"), "password");
  await userEvent.click(screen.getByRole("button", { name: "サインイン" }));

  await expect(screen.findByText(productName)).resolves.toBeInTheDocument();
});

it("サインアウトすると、取得済みのデータを消してサインイン画面に移る", async () => {
  const { queryClient } = openApp();
  await screen.findByText(productName);

  await userEvent.click(screen.getByRole("button", { name: "サインアウト" }));

  await expect(screen.findByRole("heading", { name: "サインイン" })).resolves.toBeInTheDocument();
  expect(queryClient.getQueryCache().getAll()).toEqual([]);
});

it("サインアウトに失敗したら、画面を移らずエラーを出す", async () => {
  server.use(
    http.post(`${AUTH_URL}/sign-out`, () =>
      HttpResponse.json({ message: "error" }, { status: 500 }),
    ),
  );
  const { router } = openApp();
  await screen.findByText(productName);

  await userEvent.click(screen.getByRole("button", { name: "サインアウト" }));

  await expect(screen.findByText("サインアウトに失敗しました。")).resolves.toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/");
});
