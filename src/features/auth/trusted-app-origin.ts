const loopbackHost = /^(?:localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/;
const highestPort = 65535;

export function isLoopbackHost(host: string | null | undefined): host is string {
  const match = typeof host === "string" ? loopbackHost.exec(host) : null;
  if (!match) {
    return false;
  }
  const port = match[1];
  return port === undefined || Number(port) <= highestPort;
}

/**
 * The origin this app may put into an absolute URL. A Host header is chosen by
 * the client, so it is used only when it names this machine. That check alone
 * does not keep other machines out: the server must also listen on 127.0.0.1
 * only, which the `dev` and `start` scripts do.
 */
export function resolveTrustedAppOrigin(host: string | null | undefined): string | null {
  return isLoopbackHost(host) ? `http://${host}` : null;
}
