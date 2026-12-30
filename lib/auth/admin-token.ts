export const ADMIN_TOKEN_COOKIE = "kit_admin_token";
export const DEFAULT_KOL_LOGIN_URL = "https://kol-dashboard-one.vercel.app/login";

export interface AdminTokenPayload {
  username?: string;
  email?: string;
  sub?: string;
  iat?: number;
  exp?: number;
  [key: string]: unknown;
}

function decodeBase64Url(input: string): Uint8Array | null {
  try {
    const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Parses a JWT payload without verifying its signature.
 */
export function parseJwtPayload(token: string): AdminTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const payloadBytes = decodeBase64Url(parts[1]);
  if (!payloadBytes) return null;

  try {
    const json = new TextDecoder().decode(payloadBytes);
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as AdminTokenPayload;
  } catch {
    return null;
  }
}

/**
 * Verifies HS256 JWT signature using Web Crypto when `secret` is provided,
 * and validates the `exp` claim against current time.
 */
export async function verifyAdminJwt(
  token: string,
  secret?: string | null
): Promise<{ valid: boolean; payload: AdminTokenPayload | null }> {
  const trimmed = token.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3) {
    return { valid: false, payload: null };
  }

  const payload = parseJwtPayload(trimmed);
  if (!payload) {
    return { valid: false, payload: null };
  }

  if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
    return { valid: false, payload: null };
  }

  if (secret && secret.trim()) {
    const sigBytes = decodeBase64Url(parts[2]);
    if (!sigBytes) {
      return { valid: false, payload: null };
    }

    try {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        "raw",
        enc.encode(secret.trim()),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["verify"]
      );
      const data = enc.encode(`${parts[0]}.${parts[1]}`);
      const sigBuffer = sigBytes.buffer.slice(
        sigBytes.byteOffset,
        sigBytes.byteOffset + sigBytes.byteLength
      ) as ArrayBuffer;
      const ok = await crypto.subtle.verify("HMAC", key, sigBuffer, data);
      if (!ok) {
        return { valid: false, payload: null };
      }
    } catch {
      return { valid: false, payload: null };
    }
  }

  return { valid: true, payload };
}
