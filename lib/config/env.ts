/**
 * Server-side environment variable accessors.
 * Never hardcode API base URLs or credentials; all values must come from `.env.local` / runtime env.
 */

function normalizeBaseUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  return trimmed.replace(/\/+$/, "");
}

export function getHrisEnv(): {
  baseUrl: string | null;
  token: string | null;
} {
  return {
    baseUrl: normalizeBaseUrl(process.env.HRIS_API_BASE_URL),
    token: process.env.HRIS_API_TOKEN?.trim() || null,
  };
}

export function getKitDigitalEnv(): {
  baseUrl: string | null;
  adminApiKey: string | null;
  useDummyMode: boolean;
} {
  return {
    baseUrl: normalizeBaseUrl(process.env.KIT_DIGITAL_API_BASE_URL),
    adminApiKey: process.env.KIT_DIGITAL_ADMIN_API_KEY?.trim() || null,
    useDummyMode: process.env.USE_DUMMY_MODE === "true",
  };
}
