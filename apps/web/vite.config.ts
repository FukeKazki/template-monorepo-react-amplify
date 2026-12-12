import path from "node:path";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// unit テストと Storybook はバックエンドを起動しない。MSW（src/lib/msw/handlers.ts）がこの URL への通信を受ける。
// ループバックにしておくと SDK が local run と同じ cookie モードで動き、モックすべき認証の通信が少なくて済む
if (process.env["VITEST"] || process.env["STORYBOOK"]) {
  process.env["AMPLIFY_BACKEND_URL"] ??= "http://localhost:59999";
  process.env["AMPLIFY_BACKEND_PUBLISHABLE_KEY"] ??= "hpk_v1.test";
}

export default defineConfig(() => {
  return {
    // AMPLIFY_BACKEND_* は `aws amplifygen3 local run` と Amplify のビルドが注入する。Vite は既定で VITE_* しか渡さない
    envPrefix: ["VITE_", "AMPLIFY_BACKEND_"],
    plugins: [
      tanstackRouter({ target: "react", autoCodeSplitting: true, routesDirectory: "./src/routes" }),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
    test: {
      // unit: 純粋なロジック(*.spec.ts等)をNode/jsdomで高速に検証するプロジェクト
      // storybook: Storyをそのままvitestのテストとして実ブラウザ(Chromium)で検証するプロジェクト
      projects: [
        {
          // extends: true でルートのplugins/resolveなどの設定を継承する
          extends: true,
          test: {
            name: "unit",
            setupFiles: ["./src/test/setup.ts"],
          },
        },
        {
          extends: true,
          // Story定義とplay関数をvitestのテストケースとして実行できるようにするプラグイン
          plugins: [storybookTest({ configDir: path.resolve(import.meta.dirname, ".storybook") })],
          // 初回実行時にViteの依存最適化が走り直してテストが不安定になるのを防ぐため事前に含めておく
          optimizeDeps: {
            include: ["msw-storybook-addon/csf3"],
          },
          test: {
            name: "storybook",
            // jsdomではなくPlaywright経由の実Chromiumでレンダリング・play関数を実行する
            browser: {
              enabled: true,
              provider: playwright(),
              instances: [{ browser: "chromium" }],
            },
          },
        },
      ],
    },
  };
});
