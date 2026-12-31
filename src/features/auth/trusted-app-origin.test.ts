import { describe, expect, it } from "vitest";

import { resolveTrustedAppOrigin } from "./trusted-app-origin";

describe("resolveTrustedAppOrigin", () => {
  it.each([
    ["127.0.0.1:3100", "http://127.0.0.1:3100"],
    ["localhost:3000", "http://localhost:3000"],
    ["localhost", "http://localhost"],
  ])("trusts the loopback host %s", (host, origin) => {
    expect(resolveTrustedAppOrigin(host)).toBe(origin);
  });

  it.each([
    ["a public host", "saa.example.test"],
    ["a host that starts with localhost", "localhost.evil.test:3100"],
    ["a host that starts with the loopback address", "127.0.0.1.evil.test"],
    ["loopback used as user info", "127.0.0.1:3100@evil.test"],
    ["a host with a path", "127.0.0.1:3100/evil.test"],
    ["a LAN address", "192.168.1.10:3100"],
    ["the wildcard address", "0.0.0.0:3100"],
    ["a port that is not a number", "localhost:abc"],
    ["a port above the valid range", "localhost:99999"],
    ["an empty host", ""],
    ["a missing host", null],
  ])("refuses %s", (_label, host) => {
    expect(resolveTrustedAppOrigin(host)).toBeNull();
  });
});
