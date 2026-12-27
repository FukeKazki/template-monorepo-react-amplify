---
name: data-fetching
description: apps/web のデータフェッチの設計方針。APIの呼び出し、TanStack Queryのフック、キャッシュの更新、DTO・ReadModel・フォーム値の変換、エラーの型を追加・変更するときに、編集の前に読む。features/*/ の repo, query, mutation, dto, read-model, form-model, error が対象。認証（サインイン・サインアウト）の呼び出しも含む。
---

# データフェッチの設計方針

パスは `apps/web/src/features/<name>/` からの相対で書く。実例は `product-management/` と `auth/` にある。テーブル、アクセス制御（RLS）、DBの型の生成は `AGENTS.md` の「データフェッチ」にある。

キャッシュには検証済みの DTO を置き、表示には `select` で変換した ReadModel を使う。

## 層と依存の向き

依存は `components/` → `query/`・`mutation/` → `repo/` → `error/`・`dto/` の一方向にする。

| 層 | 役割 | import してよい層 |
| --- | --- | --- |
| `query/` | `useQuery` を使うフック、クエリキー | `repo/` `read-model/` `form-model/` `error/` `dto/` |
| `mutation/` | `useMutation` を使うフック | `repo/` `form-model/` `read-model/` `error/` `dto/`、`query/` のクエリキー |
| `repo/` | Data API と認証の呼び出し、DTO の検証 | `error/` `dto/` |
| `read-model/` | 表示用の型と、DTO からの変換 | `dto/` |
| `form-model/` | フォームのスキーマ、値の型、変換 | `dto/` |
| `error/` | 失敗を表す class | `dto/` の ID |
| `dto/` | レスポンスのスキーマ、リクエストの型、ID | なし |

コンポーネント側の規約は `/component-structure` にある。

## `error/`

- 失敗は throw せず、戻り値の union で返す。
- エラーは `class XxxError extends TaggedError("XxxError")<{...}> {}`（`better-result`）で定義する。画面に出す文言は `override readonly message = "..."` で持たせる。
- バックエンドが返した理由も画面に出すときは、`message` とは別の項目で持たせる（`auth/error/auth-errors.ts` の `reason`）。
- class を使うのはエラーだけにする。DTO、ReadModel、フォーム値は型と関数で書く。

## `repo/`

- 1操作を1ファイルにし、`@/lib/amplify/client` の `backend` を直接 import する。TanStack Query に依存させない。`repo/` の外で `backend` を使ってよいのは、画面を開く前にサインインを確かめる `src/routes/_authenticated.tsx` だけである。
- 戻り値の型を明示する。引数と戻り値は DTO とエラー、ID は `ProductId` にし、`database.types.ts` や SDK の型を外に出さない。
- `backend` は失敗を `{ data, error }` の `error` で返すが、例外を投げることもある。`error` の確認と `try` / `catch` の両方を書き、どちらも `XxxError` にする。
- DB の列名は snake_case、DTO は camelCase にする。取得では select の別名（`repo/product-columns.ts` の `imageUrl:image_url`）で、登録・更新では `repo/` の中で `image_url: request.imageUrl` と書いて詰め替える。
- 取得では、レスポンスを `const json: v.InferInput<typeof Schema> = data` で受けてから `v.safeParse` に渡す。`v.safeParse` の引数は `unknown` なので、注釈を省くと DB の型とのズレを `typecheck` が検出できない。
- 検証に失敗したら `InvalidXxxError` を返す。一覧に不正な要素が1つでもあれば、除外せず全体をエラーにする。
- 1件の取得は `.maybeSingle()` を使い、`data` が `null` なら `XxxNotFoundError` を返す。uuid として不正な ID には PostgreSQL が `22P02` を返すので、これも見つからない扱いにする（`repo/postgrest-error.ts`）。
- 更新・削除は、対象が0件でも成功として返る。`.select("id")` を付け、返った行が0件なら `XxxNotFoundError` を返す。
- 登録・更新・削除は、`error` の有無と対象の件数だけで成否を決める。戻り値は `undefined | XxxError` にし、行の内容は検証しない。保存済みなのに失敗と見せると、二重送信につながる。

## `query/`

- `repo/` の戻り値は、`throwIfError`（`@/lib/better-result/throw-if-error`）で TanStack Query の throw に変換する。
- `queryOptions` は、使うフックと同じ `query/use-xxx.ts` に定義し、export しない。
- フックは `useQuery({ ...xxxQueryOptions(), select: toXxx })` の形にする。別の形のデータが必要なら、クエリは変えずに変換関数とフックを足す。
- クエリキーは `query/product-keys.ts` の `productKeys` のようにまとめる。取得でも invalidate / remove でも直書きしない。
- `retry: false` にする。取得の一時的な失敗（429、502、503、504、通信エラー）は SDK が3回まで再送する。TanStack Query でも再試行すると回数が掛け算になり、エラーの表示が遅れる。

## `mutation/`

- 検証済みのフォーム値をそのまま受け取り、フックの中で `toUpdateProductRequestDto` などを使ってリクエスト DTO に変換する。
- `onSuccess` で、影響するキャッシュをすべて更新する。登録は一覧を invalidate する。更新は一覧と詳細を invalidate し、詳細の再取得を待つ。削除は一覧を invalidate し、詳細を remove する。サインアウトは、前のユーザーのデータを残さないよう `queryClient.clear()` を呼ぶ。

## `read-model/`

- 変換は普通の関数で書き、プレーンオブジェクトを返す。
- 型は `ReturnType` で導出せず、明示的に定義して戻り値に注釈する。例は `(dto: ProductDto): ProductDetail =>` である。
- 表示に使う値だけを持たせる。`priceLabel` を持たせ、生の `price` は含めない。
- 更新系では使わない。

## `form-model/`

- フォームの valibot スキーマ、値の型、DTO → フォーム値の変換、フォーム値 → リクエスト DTO の変換を置く。React と TanStack Query に依存させない。
- 編集フォームの初期値は、詳細表示と同じクエリから `select: toProductEditFormValues` で受け取る。
- 初期値は、取得が終わってから描画するフォームの `defaultValues` に渡す。`useEffect` と `reset` で流し込まない。再取得で入力中の値が消える。

## 確かめ方

- `repo/`、`dto/`、`read-model/`、`form-model/` は、隣に `*.spec.ts` を置く。`repo/` は `repo/repo.spec.ts` にまとめる。
- 更新の反映、再試行、再取得の挙動は、`apps/web/src/test/product-management.spec.tsx` のように実際のルートを描画して確かめる。キャッシュ更新の漏れは、`repo/` やフックの型では検出できない。
- テストと Story で動かすには、モックも用意する（`/msw-mocks`）。開発サーバーはモックを使わず、ローカルのバックエンドにつなぐ。
