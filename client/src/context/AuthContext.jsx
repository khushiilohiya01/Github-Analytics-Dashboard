import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import * as api from "../api/client.js";

const AuthContext = createContext(null);

const LOGGED_OUT = { status: "ready", user: null };
const UNKNOWN = { status: "unknown", user: null };

const RETRY_DELAY_MS = 1000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// No answer, or a server error, is often brief: for example while the server starts up
// or reconnects to the database. A 401 is a real answer: nobody is logged in.
const isTemporary = (error) => error.status === 0 || error.status >= 500;

// Never fails: if the server cannot tell us who is logged in, even after one more try
// a moment later, the status is "unknown"
async function checkLogin() {
  for (let attempt = 1; ; attempt++) {
    try {
      return { status: "ready", user: await api.getCurrentUser() };
    } catch (error) {
      if (attempt === 2 || !isTemporary(error)) return UNKNOWN;
      await wait(RETRY_DELAY_MS);
    }
  }
}

// status is "loading" until we know who is logged in, then "ready" or "unknown"
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: "loading", user: null });
  const latestCheck = useRef(0);

  // Each check starts from nothing, and only the newest one counts. Someone may log in
  // before a check finishes, so a "ready" status is never replaced.
  async function startCheck() {
    const check = ++latestCheck.current;
    const result = await checkLogin();
    if (check !== latestCheck.current) return;
    setAuth((current) => (current.status === "ready" ? current : result));
  }

  useEffect(() => {
    startCheck();
  }, []);

  // Used by "Try again"
  const retry = startCheck;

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
