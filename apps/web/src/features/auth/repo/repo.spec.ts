import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/lib/msw/node";
import { SignInError, SignOutError, SignUpError } from "../error/auth-errors";
import { AUTH_URL } from "../msw/handlers";
import { signIn } from "./sign-in";
import { signOut } from "./sign-out";
import { signUp } from "./sign-up";

const credentials = { email: "user@example.com", password: "password" };

describe.each([
  {
    name: "signIn",
    path: "/sign-in/email",
    run: () => signIn(credentials),
    failure: SignInError,
    reason: "Rejected",
  },
  {
    name: "signUp",
    path: "/sign-up/email",
    run: () => signUp(credentials),
    failure: SignUpError,
    reason: "Rejected",
  },
  { name: "signOut", path: "/sign-out", run: () => signOut(), failure: SignOutError },
])("$name", ({ path, run, failure, reason }) => {
  it("成功したら何も返さない", async () => {
    expect(await run()).toBeUndefined();
  });

  it("拒否されたら、失敗のエラーを返す", async () => {
    server.use(
      http.post(`${AUTH_URL}${path}`, () =>
        HttpResponse.json({ message: "Rejected" }, { status: 401 }),
      ),
    );

    const result = await run();

    expect(result).toBeInstanceOf(failure);
    expect(result).toMatchObject({ cause: { message: "Rejected" }, ...(reason && { reason }) });
  });

  it("通信に失敗したら、throwせず失敗のエラーを返す", async () => {
    server.use(http.post(`${AUTH_URL}${path}`, () => HttpResponse.error()));

    expect(await run()).toBeInstanceOf(failure);
  });
});
