export const AUTH_TOKEN_KEY = "imagecontrol.jwt";

function decodeJwtPayload(token: string): any | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payloadBase64Url = parts[1];
    const payloadBase64 = payloadBase64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = payloadBase64.padEnd(Math.ceil(payloadBase64.length / 4) * 4, "=");
    const json = atob(padded);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function getJwtExpiryMs(token: string): number | null {
  const payload = decodeJwtPayload(token);
  const exp = payload?.exp;
  if (typeof exp !== "number" || !Number.isFinite(exp)) return null;
  return exp * 1000;
}

export function isAuthTokenValid(token: string): boolean {
  if (!token) return false;
  const expMs = getJwtExpiryMs(token);
  // If token has no exp, treat it as invalid for safety.
  if (expMs == null) return false;
  const CLOCK_SKEW_MS = 30_000;
  return Date.now() < expMs - CLOCK_SKEW_MS;
}

export function getAuthToken(): string | null {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) return null;
  if (!isAuthTokenValid(token)) {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    return null;
  }
  return token;
}

export function setAuthToken(token: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function isLoggedIn(): boolean {
  return getAuthToken() !== null;
}
