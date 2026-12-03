import React, { createContext, useContext, useEffect, useState } from "react";
import { api, keep, sessionRestoreDone, setToken } from "../services/api";

export type Shopper = { id: number; name: string; phone: string; email?: string; username?: string };
type Ctx = {
  ready: boolean; shopper: Shopper | null;
  signIn: (p: { token: string; shopper: Shopper }) => Promise<void>;
  signOut: () => Promise<void>;
  update: (s: Shopper) => Promise<void>;
};
const SessionContext = createContext<Ctx>(null as unknown as Ctx);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [shopper, setShopper] = useState<Shopper | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const t = await keep.get("token");
        const saved = await keep.get("shopper");
        if (t && saved) setToken(t);
        sessionRestoreDone();   // the sign-in is attached from here on: waiting screens may now load
        if (t && saved) {
          try { setShopper(await api<Shopper>("/store/auth/me/", { early: true })); }
          catch (e: any) {
            if (e?.status === 401) { setToken(null); await keep.del("token"); await keep.del("shopper"); }
            else setShopper(JSON.parse(saved)); // no internet: stay signed in
          }
        }
      } catch {
        setToken(null);   // saved sign-in could not be read: start signed out (the login screen shows)
      } finally {
        sessionRestoreDone();   // always (calling it twice is harmless), so no request waits forever
        setReady(true);   // always: otherwise the sign-in check never runs
      }
    })();
  }, []);

  const signIn = async (p: { token: string; shopper: Shopper }) => {
    setToken(p.token);
    await keep.set("token", p.token);
    await keep.set("shopper", JSON.stringify(p.shopper));
    setShopper(p.shopper);
  };
  const signOut = async () => {
    try { await api("/store/auth/logout/", { method: "POST", body: {} }); } catch {}
    setToken(null);
    await keep.del("token");
    await keep.del("shopper");
    setShopper(null);
  };
  const update = async (s: Shopper) => {
    setShopper(s);
    await keep.set("shopper", JSON.stringify(s));
  };
  return <SessionContext.Provider value={{ ready, shopper, signIn, signOut, update }}>{children}</SessionContext.Provider>;
}