// 認証APIの型とのズレは、repo/ でリクエストに渡すところで typecheck が検出する
export type CredentialsRequestDto = {
  email: string;
  password: string;
};
