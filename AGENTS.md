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

CI（[ci.yml](.github/workflows/ci.yml)）は `lint` → `format:check` → `typecheck` → `test:unit`（Storybookのplay関数テストは含まない） → `build` の順で実行される。変更後はこの順でローカル確認するとCI通過の見込みが立てやすい。デプロイはCIでは行わない（後述）。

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
- `src/features/<feature-name>/` — 機能単位のディレクトリに、`components/`（コンポーネントと `*.stories.tsx`）、`query/`（TanStack Queryの `useQuery` カスタムフック）、`mutation/`（TanStack Queryの `useMutation` カスタムフック）、`port/`（取得関数の型とエラー型、select する列）、`read-model/`（valibotでのスキーマ検証・整形ロジックとその `*.spec.ts`）などのサブディレクトリを持つ構成（例: `features/product-management/`、`features/auth/`）。新規機能もこのパターンに従う。
- `src/routes/` — TanStack Routerのファイルベースルーティング定義（`__root.tsx` がルートレイアウト）。`_authenticated.tsx` はパスを持たないレイアウトルートで、`beforeLoad` で `backend.auth.getSession()` を確認し、未サインインなら `/sign-in` にリダイレクトする。**サインインが必要な画面は `routes/_authenticated/` 配下に置く**。`sign-in.tsx` / `sign-up.tsx` は誰でも開ける。`routeTree.gen.ts` は自動生成物なので直接編集しない。
- `src/ui/` — shadcn/ui 由来の再利用可能UIプリミティブ（例: `ui/button.tsx`）。shadcn CLIで追加されるコンポーネントの置き場所（[components.json](apps/web/components.json) の `aliases.ui` 参照）。
- `src/lib/msw/` — MSWのリクエストハンドラ（`handlers.ts`）と Node 向けセットアップ（`node.ts`、Vitestのunitテストで使用）。Storybook は `.storybook/preview.tsx` の `msw-storybook-addon` から同じ `handlers` を使う。開発サーバーではMSWを使わない（`local run` の本物のバックエンドに繋ぐ）。
- `src/lib/utils.ts` — `cn()` などの共通ユーティリティ。
- `src/test/setup.ts` — Vitestの `unit` プロジェクト向けグローバルセットアップ（MSWサーバーの起動/リセット/終了、Testing Libraryの `cleanup`）。
- パスエイリアス `@/*` は `src/*` を指す（[tsconfig.json](apps/web/tsconfig.json) と [vite.config.ts](apps/web/vite.config.ts) の両方で定義）。

### データフェッチ

型は **`migrations/*.sql` → ローカルDB → `pnpm gen:types` → `database.types.ts` → `backend` クライアント** の順に流れる。テーブルや列を変えたら、マイグレーションを適用してから `gen:types` を実行し、`pnpm typecheck` で呼び出し側のズレを検出する。

- データアクセスは `backend.from(...)` を `features/<name>/query/` `mutation/` の TanStack Query フック内に閉じ込める。コンポーネントから直接呼ばない。
- DBの列名は snake_case（`image_url`）、アプリ側は camelCase（`imageUrl`）。読み込みは select の別名（`port/fetch-product-detail.ts` の `PRODUCT_RECORD_COLUMNS = "id, name, price, imageUrl:image_url"`）で、書き込みは mutation 内で `image_url: imageUrl` に詰め替える。
- 戻り値は `{ data, error }`。`error` を見て feature ごとの `TaggedError`（`better-result`）に包む。1件取得は `.maybeSingle()` で、`data === null` を not found とする（uuid として不正な id は PostgreSQL が `22P02` を返すので、これも not found 扱い）。
- 値の制約（必須、0以上など）はフォームの valibot スキーマと SQL の `CHECK` 制約の両方で守る。サーバー側のロジックが必要になったら、Postgres の関数（`backend.rpc(...)`）を検討する。
- APIレスポンスの検証・変形はvalibotのスキーマを `features/<name>/read-model/` に定義し、`safeParse` で行う。

### モック（unitテスト・Storybook）

- `vite.config.ts` は Vitest / Storybook 実行時に `AMPLIFY_BACKEND_URL=http://localhost:59999`（ダミー）を注入し、MSWがそこへの通信を受ける。ループバックにしているのは、SDK が local run と同じ cookie モードで動き、モックすべき認証の通信が少なくて済むため（非ループバックの `http://` は SDK が拒否する）。
- ハンドラは PostgREST の形で書く（`GET <url>/rest/products?id=eq.<id>` など）。`.single()` / `.maybeSingle()` の要求は `Accept: application/vnd.pgrst.object+json` で来るので、Story でレスポンスを差し替えるときは `pgrstJson(request, rows)` を使う。
- 既定のハンドラは「サインイン済み」として振る舞う。SDK はリクエストのたびに `/auth/get-session` と `/auth/token`（Data API 用の JWT。exp だけ読まれるので署名なしで足りる）を呼ぶため、この2つは常に必要。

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
- Vite設定（[vite.config.ts](apps/web/vite.config.ts)）は `vitest/config` の `defineConfig` を使い、Vite設定とVitest設定を1ファイルに統合している。`test.projects` で `unit`（jsdom）と `storybook`（`@storybook/addon-vitest` + Playwright経由の実Chromiumで各Storyをテストとして実行）の2プロジェクトに分割している。
- Tailwind CSS v4は `@tailwindcss/vite` プラグイン経由で導入（別途のtailwind.config.jsは存在しない）。

### Lint/Format

[oxlint](https://oxc.rs/) と [oxfmt](https://oxc.rs/) を使用（ESLint/Prettierではない）。設定は [.oxlintrc.json](.oxlintrc.json)（`react`, `react-perf` プラグイン、`correctness`カテゴリをerror化）と [.oxfmtrc.json](.oxfmtrc.json)。
