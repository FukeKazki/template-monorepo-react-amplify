import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";
import { expect } from "storybook/test";
import { AUTH_URL } from "../../msw/handlers";
import { SignOutButton } from "./index";

const meta = {
  component: SignOutButton,
} satisfies Meta<typeof SignOutButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.findByRole("button", { name: "サインアウト" })).resolves.toBeEnabled();
  },
};

export const SubmitError: Story = {
  beforeEach({ msw }) {
    msw.use(
      http.post(`${AUTH_URL}/sign-out`, () =>
        HttpResponse.json({ message: "Internal Server Error" }, { status: 500 }),
      ),
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "サインアウト" }));

    await expect(canvas.findByText("サインアウトに失敗しました。")).resolves.toBeInTheDocument();
  },
};
