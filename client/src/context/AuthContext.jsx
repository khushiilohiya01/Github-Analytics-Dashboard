import { createContext, useContext, useEffect, useState } from "react";
import * as api from "../api/client.js";

const AuthContext = createContext(null);

// status is "loading" until we know who is logged in, then "ready",
// or "unknown" if the server could not tell us
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: "loading", user: null });

  useEffect(() => {
    // Someone may log in before this answer arrives, so only use it while still loading
    const finishLoading = (result) =>
      setAuth((current) => (current.status === "loading" ? result : current));

    api.getCurrentUser().then(
      (user) => finishLoading({ status: "ready", user }),
      () => finishLoading({ status: "unknown", user: null }),
    );
  }, []);

  async function register(details) {
    setAuth({ status: "ready", user: await api.register(details) });
  }

  async function login(details) {
    setAuth({ status: "ready", user: await api.login(details) });
  }

  async function logout() {
    await api.logout();
    setAuth({ status: "ready", user: null });
  }

  return <AuthContext value={{ ...auth, register, login, logout }}>{children}</AuthContext>;
}

export function useAuth() {
  return useContext(AuthContext);
}
