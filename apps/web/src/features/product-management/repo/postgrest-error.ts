// uuid として不正な id（URLの打ち間違いなど）を渡すと、PostgreSQL が 22P02 を返す
export const isInvalidIdError = (error: { code: string }): boolean => error.code === "22P02";
