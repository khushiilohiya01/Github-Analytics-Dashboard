// Checks the settings the server needs. Returns a list of problems, empty when all is well.
// Only the names of settings are mentioned, never their values.
export function findSettingProblems(env) {
  const problems = [];
  if (!env.MONGODB_URI) problems.push("MONGODB_URI is missing.");
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) problems.push("JWT_SECRET must have at least 32 characters.");
  if (!env.GITHUB_TOKEN) problems.push("GITHUB_TOKEN is missing.");
  return problems;
}

// True on the live site. Vercel sets VERCEL_ENV on its servers; elsewhere, set NODE_ENV=production.
export function isProduction() {
  return process.env.NODE_ENV === "production" || ["production", "preview"].includes(process.env.VERCEL_ENV);
}
