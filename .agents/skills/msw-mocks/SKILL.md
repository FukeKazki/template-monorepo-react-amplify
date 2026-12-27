---
name: msw-mocks
description: apps/web のMSWモックの方針。features/*/msw/ のハンドラや例データを追加・変更するとき、テストやStoryでData APIや認証のレスポンスを差し替えるとき、テーブルや列の変更に合わせてモックを直すときに、編集の前に読む。
---

# MSW モックの方針

パスは `apps/web/` からの相対で書く。実例は `src/features/product-management/msw/` と `src/features/auth/msw/` にある。

unitテストと Storybook は、`src/lib/msw/handlers.ts` に登録した同じハンドラを使う。開発サーバー（`pnpm dev:local`）はモックを使わず、ローカルのバックエンドにつなぐ。

## 置き場所

| ファイル | 書くこと |
| --- | --- |
| `src/features/<name>/msw/examples.ts` | レスポンスの例データと、その型 |
| `src/features/<name>/msw/handlers.ts` | リクエストハンドラと、その URL（`PRODUCTS_URL` など） |
| `src/lib/msw/handlers.ts` | 各 feature のハンドラの登録だけ |
| `src/lib/msw/backend.ts` | バックエンドの URL と、PostgREST の形で返す関数（`pgrstJson`、`idFilter`） |

バックエンドの URL は、`vite.config.ts` がテストと Storybook の実行時だけ注入するダミー（`http://localhost:59999`）である。ループバック以外の `http://` は SDK が拒否するので変えない。

## 例データ

- 変数名は `PRODUCT_EXAMPLES` のように UPPER_SNAKE_CASE にする。
- 型は `src/lib/amplify/database.types.ts` の `Row` から引き、列名は `repo/` の select の別名（`imageUrl:image_url`）に揃える。手で書き直さない。
- `readonly Readonly<ProductResponse>[]` のように読み取り専用にする。
- Story とテストも同じ例データを import する。

## ハンドラ

- 素の `msw` の `http` ヘルパーで、PostgREST の形で書く。テーブルごとに URL は1つで、対象は `?id=eq.<id>` で決まる（`idFilter`）。更新は PUT ではなく PATCH である。
- 行を返すときは `pgrstJson(request, rows)` を使う。`.single()` のように1件を求める要求（`Accept: application/vnd.pgrst.object+json`）との違いを吸収する。
- 成功だけでなく、見つからない場合も返す。PostgREST に 404 は無い。存在しない ID には0件の成功を、uuid として不正な ID には 400 と `22P02` を返す。
- 認証のハンドラは「サインイン済み」として振る舞う。SDK はデータの要求のたびに `/auth/get-session` と `/auth/token` を呼ぶので、この2つは消さない。
- 状態を持たせない。登録・更新・削除は、リクエストと例データだけからレスポンスを作り、次の取得に反映しない。

## レスポンスを差し替える

共有のハンドラに条件分岐を足さず、使う側で差し替える。

- Story では `beforeEach({ msw }) { msw.use(...) }` を使う。読み込み中は `await delay("infinite")` で作る。
- unitテストでは `server.use(...)` を使う。`src/test/setup.ts` がテストごとに元へ戻す。
- エラーの表示を確かめるときは 500 を返す。429、502、503、504、通信エラーは、取得だと SDK が間隔を空けて3回再送するので、表示まで数秒かかる。これらを使うテストでは、`Retry-After` ヘッダーか偽のタイマーで待ち時間を縮める。
- 未サインインは、`/auth/get-session` に `null` を返して作る（`src/test/auth.spec.tsx`）。
- 登録・更新・削除の反映を確かめるテストだけ、そのテストファイルの中で状態を持つハンドラに差し替える。`src/test/product-management.spec.tsx` の `useStatefulServer` が実例である。
