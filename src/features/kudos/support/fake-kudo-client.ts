import type { SupabaseClient } from "@supabase/supabase-js";

type ErrorLike = { message: string; code?: string } | null;
type Outcome = { data?: unknown; error?: ErrorLike };
type QueryResult = { data: unknown; error: ErrorLike };

export type FakeOptions = {
  // What the auth server confirms through getUser().
  user?: { id: string } | null;
  // What getSession() would hold. The code under test must never trust it.
  sessionUser?: { id: string } | null;
  rpc?: Outcome;
  // Rows returned for from(table). A table not listed returns an empty list.
  tables?: Record<string, unknown>;
  storage?: Outcome;
};

export type FakeCalls = {
  getUser: number;
  getSession: number;
  rpc: Array<{ name: string; args: unknown }>;
  from: string[];
  storage: Array<{ method: string; path: string }>;
};

export type FakeKudoClient = { client: SupabaseClient; calls: FakeCalls };

// Any query method returns the same builder, and awaiting it yields the result.
function queryBuilder(result: () => QueryResult): object {
  const target: Record<PropertyKey, unknown> = {
    then: (onFulfilled: (value: QueryResult) => unknown, onRejected?: (reason: unknown) => unknown) =>
      Promise.resolve(result()).then(onFulfilled, onRejected),
  };
  const builder: object = new Proxy(target, {
    get: (known, property) => (property in known ? known[property] : () => builder),
  });
  return builder;
}

// A hand-written stand-in for the Supabase client, mocked only at this boundary.
export function createFakeKudoClient(options: FakeOptions): FakeKudoClient {
  const calls: FakeCalls = { getUser: 0, getSession: 0, rpc: [], from: [], storage: [] };
  const outcome = (source?: Outcome): QueryResult => ({
    data: source?.data ?? null,
    error: source?.error ?? null,
  });
  const record = (method: string, path: string) => {
    calls.storage.push({ method, path });
    return outcome(options.storage);
  };

  const client = {
    auth: {
      getUser: async () => {
        calls.getUser += 1;
        return options.user
          ? { data: { user: options.user }, error: null }
          : { data: { user: null }, error: { message: "Auth session missing" } };
      },
      getSession: async () => {
        calls.getSession += 1;
        return { data: { session: options.sessionUser ? { user: options.sessionUser } : null }, error: null };
      },
    },
    rpc: (name: string, args?: unknown) => {
      calls.rpc.push({ name, args });
      return queryBuilder(() => outcome(options.rpc));
    },
    from: (table: string) => {
      calls.from.push(table);
      return queryBuilder(() => ({ data: options.tables?.[table] ?? [], error: null }));
    },
    storage: {
      from: () => ({
        upload: async (path: string) => record("upload", path),
        download: async (path: string) => record("download", path),
        remove: async (paths: string[]) => record("remove", paths.join(",")),
        list: async (path?: string) => record("list", path ?? ""),
      }),
    },
  };

  return { client: client as unknown as SupabaseClient, calls };
}
