import { authHandlers } from "@/features/auth/msw/handlers";
import { productHandlers } from "@/features/product-management/msw/handlers";

export const handlers = [...authHandlers, ...productHandlers];
