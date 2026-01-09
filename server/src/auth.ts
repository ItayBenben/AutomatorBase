import { OAuth2Client, type TokenPayload } from "google-auth-library";

export type AuthInfo = {
  sub?: string;
  email?: string;
  emailVerified?: boolean;
  issuer?: string;
  audience?: string;
};

function parseBearer(authHeader: string | undefined): string | undefined {
  if (!authHeader) return undefined;
  const m = authHeader.match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || undefined;
}

export async function verifyGoogleIdToken(options: {
  authorizationHeader: string | undefined;
  googleClientId: string | undefined;
}): Promise<{ token: string | undefined; payload: TokenPayload | undefined }> {
  const token = parseBearer(options.authorizationHeader);
  if (!token) return { token: undefined, payload: undefined };
  if (!options.googleClientId) {
    throw new Error("GOOGLE_CLIENT_ID is required to verify Authorization tokens");
  }

  const client = new OAuth2Client();
  const ticket = await client.verifyIdToken({
    idToken: token,
    audience: options.googleClientId
  });
  const payload = ticket.getPayload();
  return { token, payload };
}

export function authInfoFromTokenPayload(payload: TokenPayload | undefined): AuthInfo | undefined {
  if (!payload) return undefined;
  return {
    sub: payload.sub,
    email: payload.email,
    emailVerified: payload.email_verified ?? undefined,
    issuer: payload.iss,
    audience: payload.aud
  };
}

