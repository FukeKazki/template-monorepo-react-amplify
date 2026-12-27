import type { Database } from "@/lib/amplify/database.types";

type ProductRow = Database["public"]["Tables"]["products"]["Row"];

// レスポンスの形は、DBの型と repo/ が select する列（PRODUCT_COLUMNS）に揃える
export type ProductResponse = Omit<ProductRow, "image_url"> & { imageUrl: ProductRow["image_url"] };

export const PRODUCT_EXAMPLES: readonly Readonly<ProductResponse>[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "ワイヤレスマウス",
    price: 2980,
    imageUrl: "https://picsum.photos/seed/mouse/100",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "メカニカルキーボード",
    price: 12800,
    imageUrl: "https://picsum.photos/seed/keyboard/100",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "USB-Cハブ",
    price: 4500,
    imageUrl: "https://picsum.photos/seed/hub/100",
  },
];
