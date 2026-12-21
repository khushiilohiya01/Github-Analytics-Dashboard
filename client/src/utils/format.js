// "undefined" means: use the visitor's own language and date style

export function formatDate(date) {
  return new Date(date).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function formatDateTime(date) {
  return new Date(date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// For example "+5 points", "−1 point" or "0 points"
export function formatPoints(points) {
  const sign = { 1: "+", "-1": "−", 0: "" }[Math.sign(points)];
  const size = Math.abs(points);
  return `${sign}${size} ${size === 1 ? "point" : "points"}`;
}

export function formatChange(points) {
  return points === 0 ? "No change" : formatPoints(points);
}
