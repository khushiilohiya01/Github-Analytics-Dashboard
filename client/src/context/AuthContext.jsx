import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "../api/client.js";

const AuthContext = createContext(null);

const LOGGED_OUT = { status: "ready", user: null };

// Never fails: if the server cannot tell us who is logged in, the status is "unknown"
async function checkLogin() {
  try {
    return { status: "ready", user: await api.getCurrentUser() };
  } catch {
    return { status: "unknown", user: null };
  }
}

// Someone may log in before the check finishes, so never replace a "ready" status
const applyCheck = (result) => (current) => (current.status === "ready" ? current : result);

// status is "loading" until we know who is logged in, then "ready" or "unknown"
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: "loading", user: null });

  useEffect(() => {
    checkLogin().then((result) => setAuth(applyCheck(result)));
  }, []);

  async function retry() {
    const result = await checkLogin();
    setAuth(applyCheck(result));
  }

  async function register(details) {
    setAuth({ status: "ready", user: await api.register(details) });
  }

  async function login(details) {
    setAuth({ status: "ready", user: await api.login(details) });
  }

  async function logout() {
    await api.logout();
    setAuth(LOGGED_OUT);
  }

  // For when the server says that the login has expired
  const endSession = () => setAuth(LOGGED_OUT);

  // Replaces the user's details, unless they logged out while the new ones were loading
  const updateUser = useCallback((user) => {
    setAuth((current) => (current.user ? { ...current, user } : current));
  }, []);

  async function trackProfile(username) {
    const githubUsername = await api.trackProfile(username);
    setAuth((current) => (current.user ? { ...current, user: { ...current.user, githubUsername } } : current));
  }

  const value = { ...auth, retry, register, login, logout, endSession, updateUser, trackProfile };
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  return useContext(AuthContext);
}
