---
type: Business Rule
title: 商品の価格
description: 商品の価格は日本円で、0 以上の整数とする。税込かどうかは決まっていない。
tags: [product, price]
status: draft
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-27T11:24:15Z" }
sources:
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

[商品](product.md)の価格は、画面に日本円の通貨形式で表示する。[^price-label]

DB は価格を 0 以上の整数に限る。[^products-table] 負の値は、登録・編集フォームも送信前に拒否する。[^form-price]

# 未決事項

- 価格が税込か税抜か。画面には、どちらとも表示していない。[^price-label]
- フォームで小数をどう案内するか。フォームの検証には整数のルールが無く、ブラウザの標準の検証が送信を止める。[^form-price]

[^products-table]: 商品テーブルの定義

[^price-label]: 価格の表示形式

[^form-price]: フォームの価格の検証
