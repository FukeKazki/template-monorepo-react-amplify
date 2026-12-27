import { backend } from "@/lib/amplify/client";
import { SignOutError } from "../error/auth-errors";

export const signOut = async (): Promise<undefined | SignOutError> => {
  try {
    const { error } = await backend.auth.signOut();
    return error ? new SignOutError({ cause: error }) : undefined;
  } catch (cause) {
    return new SignOutError({ cause });
  }
};
