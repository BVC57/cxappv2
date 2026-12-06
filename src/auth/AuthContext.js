import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiGetWithFallback, apiPostWithFallback } from "../api/client";
import { clearSession, readSession, saveSession } from "./session";
import { clearScreenCache } from "../utils/screenCache";
import { subscribeAppRefresh } from "../utils/refreshEvents";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const session = await readSession();
        if (!session.token) {
          if (!active) return;
          setUser(null);
          setToken(null);
          setInitializing(false);
          return;
        }

        if (active) {
          setToken(session.token);
          if (session.user) {
            setUser(session.user);
          }
          setInitializing(false);
        }

        try {
          const { data } = await apiGetWithFallback("/auth/me");
          if (!active) return;
          await saveSession({ token: session.token, user: data.user });
          setUser(data.user);
          setToken(session.token);
        } catch (error) {
          const status = error?.response?.status;
          if (status === 401 || status === 403 || !session.user) {
            await clearSession().catch(() => {});
            clearScreenCache();
            if (!active) return;
            setUser(null);
            setToken(null);
          }
        }
      } catch {
        // Ignore session bootstrap errors
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return subscribeAppRefresh((reason) => {
      if (reason === "auth_expired") {
        clearScreenCache();
        setToken(null);
        setUser(null);
      }
    });
  }, []);

  const persistAuth = async (nextToken, nextUser) => {
    await saveSession({ token: nextToken, user: nextUser });
    setToken(nextToken);
    setUser(nextUser);
  };

  const login = async ({ email, password }) => {
    const { data } = await apiPostWithFallback("/auth/login", {
      email: email.trim().toLowerCase(),
      password: password.trim()
    });
    await persistAuth(data.token, data.user);
    return data.user;
  };

  const register = async ({ name, email, password, referralCode }) => {
    const { data } = await apiPostWithFallback("/auth/register", {
      name: name?.trim(),
      email: email.trim().toLowerCase(),
      password: password.trim(),
      referralCode: referralCode?.trim().toUpperCase()
    });
    await persistAuth(data.token, data.user);
    return data.user;
  };

  const refreshProfile = async () => {
    if (!token) return null;
    try {
      const { data } = await apiGetWithFallback("/auth/me");
      await persistAuth(token, data.user);
      return data.user;
    } catch {
      return null;
    }
  };

  const updateStoredUser = async (nextUser) => {
    if (!token) return;
    await persistAuth(token, nextUser);
  };

  const signOut = async () => {
    const previousToken = token;
    await clearSession().catch(() => {});
    clearScreenCache();
    setToken(null);
    setUser(null);

    try {
      if (previousToken) {
        await apiPostWithFallback("/auth/logout", {}, { headers: { Authorization: `Bearer ${previousToken}` } });
      }
    } catch {}
  };

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(token),
      login,
      register,
      refreshProfile,
      updateStoredUser,
      signOut
    }),
    [user, token, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
