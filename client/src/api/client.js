// Every request to our server goes through this file.

const UNREACHABLE = "The server can't be reached right now. Please try again in a moment.";

// GitHub's rules: letters, digits and single hyphens, with no hyphen at the start or end
const USERNAME = /^(?=.{1,39}$)[a-z\d]+(-[a-z\d]+)*$/i;

// "message" can be shown to the visitor. "fields" holds messages for form fields.
export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

async function request(path, { method = "GET", body, signal } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      credentials: "include", // Send the login cookie
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(UNREACHABLE, 0);
  }

  if (res.status === 204) return null;

  // Our server always answers with JSON. Anything else means something in between
  // answered instead, such as the Vite proxy when the server is stopped.
  const data = await res.json().catch(() => null);
  if (res.ok && data) return data;
  throw new ApiError(data?.error?.message ?? UNREACHABLE, res.status, data?.error?.fields);
}

export async function getProfileReport(username, signal) {
  // Checked here too, because a name such as ".." would change the address we call
  if (!USERNAME.test(username)) throw new ApiError("Enter a valid GitHub username", 400);
  return request(`/profiles/${username}`, { signal });
}

// Returns the logged-in user, or null when nobody is logged in
export async function getCurrentUser() {
  try {
    return (await request("/auth/me")).user;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export async function register(details) {
  return (await request("/auth/register", { method: "POST", body: details })).user;
}

export async function login(details) {
  return (await request("/auth/login", { method: "POST", body: details })).user;
}

export async function logout() {
  await request("/auth/logout", { method: "POST" });
}
