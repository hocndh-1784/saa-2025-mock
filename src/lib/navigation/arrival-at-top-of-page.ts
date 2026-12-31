let awaitedPathname: string | null = null;

/** A route link was followed: the page at this path is to open at its top. */
export function awaitArrivalAtTop(pathname: string): void {
  awaitedPathname = pathname;
}

/** The visitor moved through the history instead, where the browser puts each page back where it was. */
export function forgetAwaitedArrival(): void {
  awaitedPathname = null;
}

/**
 * True once, when the page a route link was followed to has opened. Arriving
 * anywhere drops the wait, so an abandoned one cannot move a later page.
 */
export function takeAwaitedArrival(pathname: string): boolean {
  const arrived = awaitedPathname === pathname;
  awaitedPathname = null;
  return arrived;
}
