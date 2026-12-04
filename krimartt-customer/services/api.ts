import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const BASE = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
export const WS_BASE = BASE.replace(/\/api\/v1\/?$/, "").replace(/^http/, "ws");   // https://x/api/v1 -> wss://x

let token: string | null = null;
export const setToken = (t: string | null) => { token = t; };
export const getToken = () => token;

/** Small saved values (sign-in token, the customer, last address).
 *  Phones: the phone's secure storage (expo-secure-store).
 *  Web: expo-secure-store has no web version, so the browser's localStorage is used. It can be blocked (strict privacy
 *  settings, some private windows): then values are kept in memory for this page only, and nothing ever crashes. */
const memory = new Map<string, string>();
const browser = {
  get: async (k: string): Promise<string | null> => {
    try { return window.localStorage.getItem(k) ?? memory.get(k) ?? null; } catch { return memory.get(k) ?? null; }
  },
  set: async (k: string, v: string): Promise<void> => {
    memory.set(k, v);
    try { window.localStorage.setItem(k, v); } catch { /* blocked: memory only */ }
  },
  del: async (k: string): Promise<void> => {
    memory.delete(k);
    try { window.localStorage.removeItem(k); } catch { /* blocked */ }
  },
};
const phone = {
  get: (k: string) => SecureStore.getItemAsync(k),
  set: (k: string, v: string) => SecureStore.setItemAsync(k, v),
  del: (k: string) => SecureStore.deleteItemAsync(k),
};
export const keep = Platform.OS === "web" ? browser : phone;

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}

/** Start-up: the saved sign-in is read from storage first (store/session.tsx). Screens open at the same time, so every
 *  request waits until that is done - otherwise the first request goes out without the sign-in and the server answers
 *  "Authentication credentials were not provided". The session marks it done (always, even when reading fails). */
let markSessionRestored: () => void = () => {};
const sessionRestored = new Promise<void>((resolve) => { markSessionRestored = resolve; });
export const sessionRestoreDone = () => markSessionRestored();

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; early?: boolean } = {}): Promise<T> {
  if (!opts.early) await sessionRestored;   // `early`: only the start-up check itself, which must not wait for itself
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Shopper ${token}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 70000);
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your internet and try again.", 0, "network");
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = typeof data === "object" ? Object.values(data as object).flat()[0] : null;
    throw new ApiError((data as any).detail ?? (typeof first === "string" ? first : "Request failed"), res.status, (data as any).code);
  }
  return data as T;
}