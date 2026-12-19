"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { backend, type AppUser, type Profile, type SignUpResult } from "@/lib/backend";

interface AuthState {
  user: AppUser | null;
  /** False until the saved session has been checked. */
  ready: boolean;
  kind: "supabase" | "local";
  signIn: (identifier: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, profile: Profile) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    backend
      .getUser()
      .then((u) => alive && setUser(u))
      .catch(() => {})
      .finally(() => alive && setReady(true));
    const off = backend.onAuthChange((u) => alive && setUser(u));
    return () => {
      alive = false;
      off();
    };
  }, []);

  const signIn = useCallback(async (identifier: string, password: string) => {
    setUser(await backend.signIn(identifier, password));
  }, []);
  const signUp = useCallback(async (email: string, password: string, profile: Profile) => {
    const result = await backend.signUp(email, password, profile);
    if (result.user) setUser(result.user);
    return result;
  }, []);
  const signOut = useCallback(async () => {
    await backend.signOut();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, ready, kind: backend.kind, signIn, signUp, signOut }),
    [user, ready, signIn, signUp, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
