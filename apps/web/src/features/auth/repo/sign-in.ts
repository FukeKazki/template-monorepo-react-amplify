import { backend } from "@/lib/amplify/client";
import type { CredentialsRequestDto } from "../dto/credentials";
import { SignInError } from "../error/auth-errors";

export const signIn = async (request: CredentialsRequestDto): Promise<undefined | SignInError> => {
  try {
    const { error } = await backend.auth.signIn.email(request);
    return error ? new SignInError({ reason: error.message, cause: error }) : undefined;
  } catch (cause) {
    return new SignInError({ cause });
  }
};
