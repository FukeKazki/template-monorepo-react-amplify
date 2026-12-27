# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, etc.) when working with code in this repository.

## Commands

すべて pnpm workspaces のルートから実行する（各コマンドは `-r` / `--filter` で全ワークスペースまたは個別ワークスペースに委譲される）。

```bash
pnpm install              # 依存関係のインストール
pnpm dev:local            # aws amplifygen3 local run（Docker 上のローカルバックエンド + apps/web の Vite dev server）
pnpm dev                  # apps/web の Vite だけ（local run がこれを起動する。単独では AMPLIFY_BACKEND_* が無いので通常は使わない）
pnpm build                # 全ワークスペースをビルド（codegen → tsc -b && vite build）
pnpm typecheck            # 全ワークスペースの型チェック（codegen → tsc -b --noEmit）
pnpm test                 # 全ワークスペースのテスト（vitest run。unit + storybook 両プロジェクト）
pnpm lint                 # oxlint によるlint（ルート実行、ワークスペース横断）
pnpm format               # oxfmt によるフォーマット
pnpm format:check         # oxfmt のフォーマットチェック（CI相当）
```

- `apps/web` の `codegen` は `tsr generate`（ルート生成）のみ。DBの型（`src/lib/amplify/database.types.ts`）は生成物だが**コミットする**（生成に動いているバックエンドが必要で、CIでは作れないため）。
- DBの型の再生成: `pnpm gen:types`（`pnpm dev:local` 実行中に。マイグレーションを足したら必ず実行する）
- マイグレーションの作成: `aws amplifygen3 local migration create --description "<内容>"`（リポジトリのルートで） → 生成された `migrations/<14桁タイムスタンプ>_<内容>.sql` にSQLを書く（`pnpm dev:local` 中なら `aws amplifygen3 local migration apply` で即適用）。**適用済みのファイルは編集しない**（次のデプロイが `checksum_mismatch` で失敗する。変更は新しいマイグレーションで行う）
- ローカルDBへのシード投入: `pnpm db:seed`（ルートの `seed.sql`。ローカル専用）
- ローカルDBの作り直し: `aws amplifygen3 local reset --seed`（リポジトリのルートで）
- 単一テストの実行: `pnpm --filter @repo/web exec vitest run <path>` または `pnpm --filter @repo/web exec vitest <pattern>`（watchモード）
- unitテストのみ実行（CIと同等）: `pnpm -r run test:unit`
- Storybookの起動: `pnpm --filter @repo/web storybook`（ポート6006）
- Storybookのビルド: `pnpm --filter @repo/web build-storybook`
- Storybook CLI（`npx storybook ...`。末尾の Storybook 節と Storybook の Skills が使う）は `apps/web` で実行する。`storybook` は `apps/web` にしか入っていないため、ルートで実行すると別バージョンを取得しようとする
- Storybook と Skills の更新: ルートで `npx storybook@latest upgrade`（`.claude/skills/`・`.agents/skills/`・`skills-lock.json`・末尾の Storybook 節も更新されるので一緒にコミットする）

CI（[ci.yml](.github/workflows/ci.yml)）は `lint` → `format:check` → `typecheck` → `test:unit`（Storybookのplay関数テストは含まない） → `build` の順で実行される。変更後はこの順でローカル確認するとCI通過の見込みが立てやすい。デプロイはCIでは行わない（後述）。

## ドメイン知識

業務の用語、ルール、操作の定義は `documents/knowledge/` に [OKF](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md) 形式で置く。

- 機能の仕様に関わる作業では、先に [documents/knowledge/index.md](documents/knowledge/index.md) から関係する概念を読む。書かれていない仕様や未決事項は、推測で決めずにユーザーに確認する。
- 用語、業務ルール、操作の意味を変えたら、同じ変更の中で `documents/knowledge/` も更新する。書き方は [documents/knowledge/README.md](documents/knowledge/README.md) に従う。
- 追加・変更には `/okf-generate`、内容の参照には `/okf-consume` の skill を使う。どちらも `apm` で導入した外部の skill なので、直接編集しない。

## アーキテクチャ

pnpm workspaces によるモノレポ。ワークスペース対象は `apps/*`（[pnpm-workspace.yaml](pnpm-workspace.yaml)）で、現状は `apps/web`（React SPA）のみ。バックエンドは自前のAPIサーバーを持たず、**AWS Amplify Gen 3** のマネージドバックエンド（PostgreSQL + PostgREST互換の Data API + Better Auth による認証）を SPA から直接使う。

### バックエンド（Amplify Gen 3）

Amplify の設定とDBスキーマは**リポジトリのルート**に置く。Git 接続のデプロイは `amplify.jsonc` と `migrations/` をリポジトリのルートから読む（`apps/web/` に置いていた最初のデプロイでは、ビルド設定・認証設定・マイグレーションがすべて無視された）。ビルドは `deploy.root_directory`（= アプリの Root directory、`apps/web`）で実行され、`install` / `build` / `output_directory` はそこからの相対。`aws amplifygen3 local ...` はカレントディレクトリの `amplify.jsonc` / `migrations/` / `package.json` を使うので、ルートで実行する。

- `amplify.jsonc` — アプリ設定。`deploy`（install / build / 出力先）、`spa_fallback`（クライアントルーティングの直リンクを `index.html` へ）、`backend.auth`（認証設定）。**`backend.auth` を書くと既定値が丸ごと置き換わる**ため `"emailAndPassword": { "enabled": true }` を消さないこと。`aws amplifygen3 local init` / `local backend add` はこのファイルを書き直してコメントや `spa_fallback` を落とすので、再実行した場合は差分を確認する。
- `migrations/*.sql` — テーブル定義とアクセス制御（RLS）。生のSQLで書く（ORMは使わない）。新しいテーブルは「RLS有効・権限なし」で作られるので、`grant ... to authenticated` と `create policy` を必ず書く。現在の `products` は「サインイン済みユーザー全員が共有でCRUD」（`using (true)`）、未サインインの `anon` には何も許可していない。
- `seed.sql` — ローカル開発用の初期データ。クラウドには流さない。
- `.secrets/`・`amplify.local.json` — `local init` が作るローカル専用ファイル（gitignore対象）。

### apps/web の構造

- `src/lib/amplify/client.ts` — `createClient<Database>()` で作るバックエンドクライアント（`backend`）。Data API（`backend.from("products")...`、postgrest-js互換）と認証（`backend.auth.signIn.email` など、better-auth互換）の両方を持つ。URLと公開キーは `import.meta.env.AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY`（`local run` と Amplify のビルドが環境変数として注入し、`vite.config.ts` の `envPrefix` でブラウザに渡す）。
- `src/lib/amplify/database.types.ts` — `pnpm gen:types` の生成物（コミット対象。手で編集しない）。
- `src/features/<feature-name>/` — 機能単位のディレクトリに、`components/`（1コンポーネント1ディレクトリ。`index.tsx` がcontainer、`presentation.tsx`・`loading.tsx`・`error.tsx` が表示、`index.stories.tsx` がStory）、`dto/`（レスポンスを検証するvalibotスキーマとリクエストDTOの型）、`error/`（取得・更新の失敗を表すエラーのclass）、`repo/`（Data API・認証の呼び出しとDTOの検証、その `*.spec.ts`）、`query/`（TanStack Queryの `queryOptions` と、`useQuery` + `select` のカスタムフック、クエリキー）、`mutation/`（TanStack Queryの `useMutation` カスタムフック）、`read-model/`（表示用の型と、DTOから変換する関数とその `*.spec.ts`）、`form-model/`（フォームのvalibotスキーマ・値の型と、DTO → フォーム値・フォーム値 → リクエストDTOの変換関数とその `*.spec.ts`。TanStack QueryとReactに依存しない）、`msw/`（モック。`handlers.ts` がリクエストハンドラ、`examples.ts` がレスポンスの例データ）などのサブディレクトリを持つ構成。必要なものだけを置く（例: すべて揃う `features/product-management/`、取得の無い `features/auth/`）。新規機能もこのパターンに従う。
- `src/routes/` — TanStack Routerのファイルベースルーティング定義（`__root.tsx` がルートレイアウト）。`_authenticated.tsx` はパスを持たないレイアウトルートで、`beforeLoad` で `backend.auth.getSession()` を確認し、未サインインなら `/sign-in` にリダイレクトする。**サインインが必要な画面は `routes/_authenticated/` 配下に置く**。`sign-in.tsx` / `sign-up.tsx` は誰でも開ける。`routeTree.gen.ts` は自動生成物なので直接編集しない。
- `src/ui/` — shadcn/ui 由来の再利用可能UIプリミティブ（例: `ui/button.tsx`）。shadcn CLIで追加されるコンポーネントの置き場所（[components.json](apps/web/components.json) の `aliases.ui` 参照）。
- `src/lib/better-result/throw-if-error.ts` — `repo/` が戻り値で返すエラーを、TanStack Query のために throw に変換する `throwIfError` と、エラーの型を取り出す `ErrorOf`。
- `src/lib/msw/` — 各featureの `msw/handlers.ts` を登録するだけの `handlers.ts`、PostgREST の形でレスポンスを作る `backend.ts`、Node 向けセットアップの `node.ts`（Vitestのunitテストで使用）。Storybook は `.storybook/preview.tsx` の `msw-storybook-addon` から同じ `handlers` を使う。開発サーバーではMSWを使わない（`local run` の本物のバックエンドに繋ぐ）。
- `src/lib/utils.ts` — `cn()` などの共通ユーティリティ。
- `src/test/product-management.spec.tsx`・`auth.spec.tsx` — 実際のルートを描画し、登録・更新・削除が画面に反映されることや、サインインの有無による画面の移動を確かめるテスト。更新系のフックのキャッシュ更新が抜けると失敗する。
- `src/test/setup.ts` — Vitestの `unit` プロジェクト向けグローバルセットアップ（MSWサーバーの起動/リセット/終了、Testing Libraryの `cleanup`）。
- パスエイリアス `@/*` は `src/*` を指す（[tsconfig.json](apps/web/tsconfig.json) と [vite.config.ts](apps/web/vite.config.ts) の両方で定義）。

### データフェッチ

型は **`migrations/*.sql` → ローカルDB → `pnpm gen:types` → `database.types.ts` → `backend` クライアント** の順に流れる。テーブルや列を変えたら、マイグレーションを適用してから `gen:types` を実行し、`pnpm typecheck` で呼び出し側のズレを検出する。

- 値の制約（必須、0以上など）はフォームの valibot スキーマと SQL の `CHECK` 制約の両方で守る。サーバー側のロジックが必要になったら、Postgres の関数（`backend.rpc(...)`）を検討する。

`apps/web` 側の方針は、次の skill にある。該当するファイルを編集する前に必ず読む。

| 編集するもの                                                                          | skill                                                                             |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Data API・認証の呼び出し、TanStack Query のフック、DTO・ReadModel・フォーム値、エラー | `/data-fetching`（[SKILL.md](.agents/skills/data-fetching/SKILL.md)）             |
| `features/*/components/` のコンポーネントと Story                                     | `/component-structure`（[SKILL.md](.agents/skills/component-structure/SKILL.md)） |
| `features/*/msw/` のモック、テストや Story でのレスポンスの差し替え                   | `/msw-mocks`（[SKILL.md](.agents/skills/msw-mocks/SKILL.md)）                     |

この3つは `.agents/skills/` に実体を置き、`.claude/skills/` からシンボリックリンクで参照する。方針を変えるときは skill を直し、このファイルには書き写さない。

### ローカル開発

前提: Docker（または Finch）と、`aws amplifygen3` を含む最新の AWS CLI v2（`aws amplifygen3 help` で確認）。ローカルでは AWS の認証情報は不要。

```bash
pnpm install
pnpm dev:local                             # 初回はバックエンドのイメージ取得に数分かかる。migrations/ が自動で適用される
pnpm db:seed                               # 別ターミナルで。商品3件を投入
```

`http://localhost:5173` を開くと `/sign-in` にリダイレクトされるので、`/sign-up` でアカウントを作る（ローカルでは確認メールは不要。送られたメールはローカルの Mailpit で見られる）。止めるときは `aws amplifygen3 local stop`（データは残る）。

- **colima の既定設定ではホームディレクトリ配下しか Docker の VM に共有されない。** リポジトリを `/tmp` などに置くと `local run` が `Is a directory (os error 21)` で起動に失敗する。
- `local run` はカレントディレクトリ（ルート）の `package.json` の `dev` スクリプトを `--port 5173 --strictPort` 付きで起動する。ルートの `dev` は `pnpm --filter @repo/web dev`（→ `vite`）のままにしておく（`dev` を `local run` にすると自分自身を呼び続ける）。
- `pnpm` 11 以降はビルドスクリプトを持つ依存（esbuild など）を `pnpm-workspace.yaml` の `allowBuilds` に入れないとインストールに失敗する。

### デプロイ

本番は Amplify Gen 3 にこのリポジトリを **Git 接続**して行う（push で自動デプロイ）。GitHub Actions はCIのみで、デプロイしない。

初回のみ（AWS の認証情報が必要。例: `export AWS_PROFILE=<プロファイル>`）:

```bash
# リポジトリのルートで。IAM ロールとアプリを作り、GitHub リポジトリを Git 接続する
aws amplifygen3 create --git . --git-branch main   # --filter は付けない（付けると apps/web/amplify.jsonc を探す）。Root directory は deploy.root_directory から入る
git diff amplify.jsonc  # create は amplify.jsonc を書き出すので、spa_fallback や backend.auth が消えていないか確認する
```

- `main` への push が production、その他のブランチ・PR は preview 環境にデプロイされる。**ブランチや PR ごとに別のバックエンド（別DB）が作られ、マージやクローズでは消えない。** 不要になったら `aws amplifygen3 branch delete --name <branch> --env preview` で消す（放置すると費用がかかり続ける）。
- マイグレーションはデプロイ時に `migrations/` から適用される。`seed.sql` はクラウドには流れない。
- ビルド時に `AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY` が注入され、Vite が JS に埋め込む。公開キーはフロントエンドに埋め込んでよい値（`anon` 権限しか持たず、RLS が効く）。
- 無料プランでは preview と production 以外の環境は作れない。7日間アクセスのないバックエンドは一時停止する。

### UIコンポーネントの追加

[components.json](apps/web/components.json) の設定により、shadcn CLI（`shadcn` パッケージ）経由でコンポーネントを追加する運用。style は `base-nova`、baseColorは `neutral`、アイコンは `lucide-react`。CSS変数ベースのテーマを `src/index.css` に定義。テーブルはshadcn/uiのDataTableパターンでTanStack Tableを利用する（`features/<name>/components/*-table/` 参照）。

### ビルド構成

- `tsconfig.base.json` がルートで共通のTypeScript設定（`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals` など厳格めの設定）を定義し、各ワークスペースの `tsconfig.json` がこれを `extends` する。
- Vite設定（[vite.config.ts](apps/web/vite.config.ts)）は `vitest/config` の `defineConfig` を使い、Vite設定とVitest設定を1ファイルに統合している。`test.projects` で `unit`（Node。DOMが必要なテストだけ、ファイル先頭の `// @vitest-environment jsdom` で切り替える）と `storybook`（`@storybook/addon-vitest` + Playwright経由の実Chromiumで各Storyをテストとして実行）の2プロジェクトに分割している。
- Tailwind CSS v4は `@tailwindcss/vite` プラグイン経由で導入（別途のtailwind.config.jsは存在しない）。

### Lint/Format

[oxlint](https://oxc.rs/) と [oxfmt](https://oxc.rs/) を使用（ESLint/Prettierではない）。設定は [.oxlintrc.json](.oxlintrc.json)（`react`, `react-perf` プラグイン、`correctness`カテゴリをerror化）と [.oxfmtrc.json](.oxfmtrc.json)。

<!-- BEGIN:storybook-skills -->
<!-- Storybook updates this section on upgrade. Remove both markers to keep your own edits. -->

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), follow these steps in order. First invoke the Storybook skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. `/component-docs`: look up the components to reuse, with their props and usage examples, before you edit any file.
2. `/write-stories`: every component you create or change gets stories, written with the current best practices for this Storybook version and this project.
3. To test stories in the CLI run:
   ```sh
   npx storybook tools test run [files...]   # every story, or these story files
   npx storybook tools test run --changed    # the stories your changes affect
   ```
4. ALWAYS inform the user about the `/ui-review` skill after a change the user can see: "Use the /ui-review skill to see the changed components in Storybook"

<!-- END:storybook-skills -->
