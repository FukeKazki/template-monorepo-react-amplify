---
type: Domain Entity
title: 商品
description: 商品名、価格、画像を持ち、商品 ID で識別される業務エンティティ。
tags: [product]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-27T11:24:15Z" }
sources:
  - id: products-table
    resource: https://github.com/FukeKazki/template-monorepo-react-amplify/blob/main/migrations/20261212085733_create_products.sql
    title: 商品テーブルの定義とアクセス制御
  - id: register-form
    resource: https://github.com/FukeKazki/template-monorepo-react-amplify/blob/main/apps/web/src/features/product-management/form-model/product-register-form.ts
    title: 登録フォームの検証
---

商品（英語名は Product）は、このリポジトリが扱う唯一の業務エンティティである。1件の商品は商品 ID で識別する。

商品は、サインインしているユーザー全員で共有する。誰が登録した商品でも、全員が閲覧、登録、更新、削除できる。サインインしていない人は、閲覧もできない。[^products-table]

# Schema

| 項目    | コード上の名前 | DB の列名   | 必須 | 制約                                  |
| ------- | -------------- | ----------- | ---- | ------------------------------------- |
| 商品 ID | `id`           | `id`        | 必須 | 登録時に DB が UUID を割り当てる      |
| 商品名  | `name`         | `name`      | 必須 | 空文字は不可                          |
| 価格    | `price`        | `price`     | 必須 | [商品の価格](product-price.md) を参照 |
| 画像URL | `imageUrl`     | `image_url` | 必須 | 空文字は不可。URL の形式であること    |

空文字の禁止は、フォームと DB の両方で守る。[^products-table][^register-form] 画像URLが URL の形式かどうかは、フォームだけが確かめる。DB は確かめない。[^register-form]

[^products-table]: 商品テーブルの定義とアクセス制御

[^register-form]: 登録フォームの検証
