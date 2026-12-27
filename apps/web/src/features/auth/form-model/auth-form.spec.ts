import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { AuthFormSchema, toCredentialsRequestDto } from "./auth-form";

const values = { email: "user@example.com", password: "password" };

describe("AuthFormSchema", () => {
  it("【正常系】メールアドレスと8文字のパスワードを受け付ける", () => {
    expect(v.parse(AuthFormSchema, values)).toEqual(values);
  });

  it.each([
    { input: { ...values, email: "" }, message: "メールアドレスを入力してください" },
    { input: { ...values, email: "user" }, message: "有効なメールアドレスを入力してください" },
    {
      input: { ...values, password: "1234567" },
      message: "パスワードは8文字以上で入力してください",
    },
  ])("【異常系】「$message」で拒否する", ({ input, message }) => {
    expect(v.safeParse(AuthFormSchema, input).issues?.map((issue) => issue.message)).toContain(
      message,
    );
  });
});

describe("toCredentialsRequestDto", () => {
  it("フォーム値を認証リクエストのDTOに変換する", () => {
    expect(toCredentialsRequestDto(values)).toEqual(values);
  });
});
