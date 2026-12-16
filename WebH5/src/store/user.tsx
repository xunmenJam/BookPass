import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { UserStore, type Profile, type VisitorUser } from "@/lib/http";

type UserContextValue = {
  token: string;
  user: VisitorUser;
  profile: Profile;
  loggedIn: boolean;
  refresh: () => void;
  setAuth: (token: string, data: VisitorUser) => void;
  logout: () => void;
  setProfile: (profile: Profile) => void;
};

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo<UserContextValue>(() => {
    const { token, data } = UserStore.Get();
    return {
      token,
      user: data,
      profile: UserStore.GetProfile(),
      loggedIn: token !== "",
      refresh,
      setAuth: (token, data) => {
        UserStore.SetAuth(token, data);
        refresh();
      },
      logout: () => {
        UserStore.Clear();
        refresh();
      },
      setProfile: (profile) => {
        UserStore.SetProfile(profile);
        refresh();
      },
    };
  }, [version, refresh]);
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
}
