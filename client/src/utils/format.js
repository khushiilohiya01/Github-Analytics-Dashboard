// "undefined" means: use the visitor's own language and date style

export function formatDate(date) {
  return new Date(date).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function formatDateTime(date) {
  return new Date(date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
