/** Accepts only paths on this site, so a crafted link cannot send the user elsewhere. */
export function safeNextPath(next: string | null): string {
  if (!next?.startsWith('/')) return '/'
  const url = URL.parse(next, window.location.origin)
  if (url?.origin !== window.location.origin || url.pathname.startsWith('//')) return '/'
  return url.pathname + url.search + url.hash
}
