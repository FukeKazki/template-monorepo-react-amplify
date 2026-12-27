import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AUTH_URL } from "../../msw/handlers";
import { AuthForm } from "./index";

const meta = {
  title: "features/Auth/AuthForm",
  component: AuthForm,
  args: { mode: "sign-in" },
} satisfies Meta<typeof AuthForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SignIn: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("メールアドレス"), "user@example.com");
    await userEvent.type(canvas.getByLabelText("パスワード"), "password123");
    await userEvent.click(canvas.getByRole("button", { name: "サインイン" }));

    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const SignUp: Story = {
  args: { mode: "sign-up" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("メールアドレス"), "new@example.com");
    await userEvent.type(canvas.getByLabelText("パスワード"), "password123");
    await userEvent.click(canvas.getByRole("button", { name: "登録する" }));

    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const ValidationError: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("パスワード"), "short");
    await userEvent.click(canvas.getByRole("button", { name: "サインイン" }));

    await expect(
      canvas.findByText("メールアドレスを入力してください"),
    ).resolves.toBeInTheDocument();
    await expect(
      canvas.findByText("パスワードは8文字以上で入力してください"),
    ).resolves.toBeInTheDocument();
  },
};

export const SubmitError: Story = {
  beforeEach({ msw }) {
    msw.use(
      http.post(`${AUTH_URL}/sign-in/email`, () =>
        HttpResponse.json(
          { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" },
          { status: 401 },
        ),
      ),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("メールアドレス"), "user@example.com");
    await userEvent.type(canvas.getByLabelText("パスワード"), "wrong-password");
    await userEvent.click(canvas.getByRole("button", { name: "サインイン" }));

    await expect(canvas.findByText("サインインに失敗しました。")).resolves.toBeInTheDocument();
    await expect(canvas.getByText("Invalid email or password")).toBeInTheDocument();
  },
};
