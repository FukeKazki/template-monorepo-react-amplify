# template-monorepo-react-amplify

pnpm workspaces によるモノレポの最小構成テンプレート。[AWS Amplify Gen 3](https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html) に Git 接続するだけで、フロントエンドとバックエンド（PostgreSQL・認証）をまとめてデプロイできる。

## 構成

```
amplify.jsonc     Amplify のアプリ設定（デプロイ・SPAフォールバック・認証）。Git デプロイはルートのこれを読む
migrations/       テーブル定義と行レベルセキュリティ（SQL）
seed.sql          ローカル開発用の初期データ
apps/
  web/            Vite + React + TypeScript の SPA（Amplify の Root directory）
```

- バックエンド: Amplify Gen 3 のマネージドバックエンド（PostgreSQL + PostgREST互換の Data API + [Better Auth](https://www.better-auth.com/) による認証）。自前のAPIサーバーは持たず、SPA から `@aws-amplifygen3/backend-client-js` で直接呼ぶ。認可は行レベルセキュリティ（RLS）で書く。
- パッケージマネージャ: pnpm
- Lint / Format: [oxlint](https://oxc.rs/) / [oxfmt](https://oxc.rs/)

### apps/web

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- ルーティング: [TanStack Router](https://tanstack.com/router)（ファイルベース。`routes/_authenticated/` 配下はサインイン必須）
- データフェッチ: [TanStack Query](https://tanstack.com/query) + Amplify の Data API（テーブルの型は `pnpm gen:types` でDBから生成してコミット）
- 認証: メールアドレス + パスワード（サインイン・サインアップ画面を同梱）
- テーブル: [TanStack Table](https://tanstack.com/table)（`shadcn/ui` のDataTableパターンで利用）
- スキーマ検証: [valibot](https://valibot.dev/)
- APIモック: [MSW](https://mswjs.io/)（unitテストとStorybookで同じハンドラを共有）
- スタイリング: [Tailwind CSS](https://tailwindcss.com/)
- UIコンポーネント: [shadcn/ui](https://ui.shadcn.com/)（[base-ui](https://base-ui.com/) ベース）
- テスト: [Vitest](https://vitest.dev/)（`unit` プロジェクトはNode。DOMが必要なテストだけファイル単位でjsdomを指定、`storybook` プロジェクトは[Playwright](https://playwright.dev/)経由の実Chromiumで実行） + [Testing Library](https://testing-library.com/)
- コンポーネントカタログ: [Storybook](https://storybook.js.org/)

## ローカルでの動かし方

前提: Node.js 24、pnpm、Docker（または Finch）、`aws amplifygen3` を含む最新の AWS CLI v2（`aws amplifygen3 help` で確認）。ローカルでは AWS アカウントは不要。

```bash
pnpm install
pnpm dev:local                             # Docker 上のローカルバックエンド + Vite（http://localhost:5173）
pnpm db:seed                               # 別ターミナルで初期データを投入
```

`/sign-up` でアカウントを作るとサインインした状態になる。colima を使っている場合、リポジトリはホームディレクトリ配下に置くこと（`/tmp` などでは起動に失敗する）。

- `pnpm lint` — oxlintでlint
- `pnpm format` / `pnpm format:check` — oxfmtでフォーマット / チェック
- `pnpm typecheck` — 型チェック
- `pnpm build` — ビルド
- `pnpm test` — テスト（Vitestの `unit` + `storybook` プロジェクトを実行。CIでは `unit` のみ実行）
- `pnpm --filter @repo/web storybook` — Storybookの起動

## デプロイ

リポジトリのルートで一度だけ実行する（AWS の認証情報が必要）。

```bash
aws amplifygen3 create --git . --git-branch main   # --filter は付けない（付けると apps/web/amplify.jsonc を探す）。Root directory は deploy.root_directory から入る
```

以降は `main` への push で production に、その他のブランチ・PR は preview 環境に自動デプロイされる。ブランチごとに作られるバックエンドは自動では消えないので、不要になったら `aws amplifygen3 branch delete` で消す。

詳細は [AGENTS.md](AGENTS.md) の「ローカル開発」「デプロイ」セクションを参照。

## ドメイン知識

業務の用語、ルール、操作の定義は [documents/knowledge/](documents/knowledge/index.md) に [OKF](https://github.com/open-knowledge-format/open-knowledge-format)（YAML frontmatter 付きの Markdown）形式で置く。書き方は [documents/knowledge/README.md](documents/knowledge/README.md) を参照。

## エージェント向けの skill

設計方針と Storybook・OKF の skill を `.claude/skills/`（Claude Code 用）と `.agents/skills/`（その他のエージェント用）に置く。どの作業でどれを使うかは [AGENTS.md](AGENTS.md) を参照。
