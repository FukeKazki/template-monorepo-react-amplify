import { backend } from "@/lib/amplify/client";
import type { CredentialsRequestDto } from "../dto/credentials";
import { SignUpError } from "../error/auth-errors";

export const signUp = async (request: CredentialsRequestDto): Promise<undefined | SignUpError> => {
  try {
    // autoSignIn（既定で有効）により、登録と同時にセッションが張られる
    const { error } = await backend.auth.signUp.email(request);
    return error ? new SignUpError({ reason: error.message, cause: error }) : undefined;
  } catch (cause) {
    return new SignUpError({ cause });
  }
};
