---
type: Business Rule
title: 商品の価格
description: 商品の価格は税込の日本円で、0 以上の整数とする。
tags: [product, price]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-27T11:34:18Z" }
sources:
  - id: price-decision
    resource: リポジトリ所有者の決定 (2026-12-27)
    title: 価格の仕様についてのリポジトリ所有者の決定
  - id: products-table
    resource: https://github.com/FukeKazki/template-monorepo-react-amplify/blob/main/migrations/20261212085733_create_products.sql
    title: 商品テーブルの定義
  - id: price-label
    resource: https://github.com/FukeKazki/template-monorepo-react-amplify/blob/main/apps/web/src/features/product-management/read-model/price-label.ts
    title: 価格の表示形式
  - id: form-price
    resource: https://github.com/FukeKazki/template-monorepo-react-amplify/blob/main/apps/web/src/features/product-management/form-model/product-price.ts
    title: フォームの価格の検証
---

[商品](product.md)の価格は、税込の日本円で表す。[^price-decision] 画面には、日本円の通貨形式に「（税込）」を付けて表示する。[^price-label]

価格は 0 以上の整数とする。負の値と小数は認めない。[^price-decision] 登録・編集フォームは、このルールに合わない価格を送信前に拒否する。[^form-price] DB も、0 以上の整数しか保存しない。[^products-table]

[^price-decision]: 価格の仕様についてのリポジトリ所有者の決定

[^products-table]: 商品テーブルの定義

[^price-label]: 価格の表示形式

[^form-price]: フォームの価格の検証
