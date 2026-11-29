import { useEffect, useState } from "react";

export interface AuthUser {
  id?: string;
  name: string;
  email?: string;
  avatar?: string;
  provider?: string;
}

const STORAGE_KEY = "chess-auth";

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get("auth");
    if (!encoded) return;
    try {
      const profile = JSON.parse(atob(decodeURIComponent(encoded))) as AuthUser;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      setUser(profile);
      window.history.replaceState({}, "", window.location.pathname);
    } catch {
      /* ignore malformed auth callback */
    }
  }, []);

  const signOut = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  return { user, signOut };
}
