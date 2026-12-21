const DEFAULT_PATH = "/dashboard";

// The login page's address, including the page to come back to afterwards
export function loginPathFor({ pathname, search }) {
  return `/login?next=${encodeURIComponent(pathname + search)}`;
}

// Anyone can write a link with their own "next" value, so only accept pages on this site
export function readReturnPath(searchParams) {
  const next = searchParams.get("next");
  if (!next?.startsWith("/")) return DEFAULT_PATH;
  try {
    const url = new URL(next, window.location.origin);
    // Browsers read a path that starts with "//" as the address of another site
    const isInside = url.origin === window.location.origin && !url.pathname.startsWith("//");
    return isInside ? url.pathname + url.search + url.hash : DEFAULT_PATH;
  } catch {
    return DEFAULT_PATH;
  }
}
