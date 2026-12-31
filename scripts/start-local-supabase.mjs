import { spawnSync } from "node:child_process";

const network = "saa-2025-mock-local";
const option = "com.docker.network.bridge.host_binding_ipv4";
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: "utf8", ...opts });
const names = run("docker", ["network", "ls", "--format", "{{.Name}}"]);
if (names.status !== 0) throw new Error("Docker network lookup failed; start the local Docker daemon first.");
if (!names.stdout.split(/\r?\n/).includes(network)) {
  const created = run("docker", ["network", "create", "-o", option + "=127.0.0.1", network]);
  if (created.status !== 0) throw new Error("Could not create project-specific loopback network.");
}
const inspected = run("docker", ["network", "inspect", network]);
if (inspected.status !== 0 || JSON.parse(inspected.stdout)[0]?.Options?.[option] !== "127.0.0.1") {
  throw new Error("Project network is not bound to loopback; refusing to start.");
}
const child = run("supabase", ["start", "--network-id", network], { stdio: "inherit" });
process.exitCode = child.status ?? 1;
