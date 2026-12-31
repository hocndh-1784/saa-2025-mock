import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { KudoActionResult } from "../kudos/kudo-action-result";
import { failed, readAsVerifiedCaller, readRows } from "../kudos/kudo-query-support";

const departmentRowSchema = z.object({ department_code: z.string().min(1) });

// The caller's own department code. No user id is taken as an argument: the
// row is chosen by the id the auth server confirms, and the row policy of
// `profiles` shows a user no other row.
export async function getMyDepartmentCode(client: SupabaseClient): Promise<KudoActionResult<string>> {
  return readAsVerifiedCaller<string>(client, async (callerId) => {
    const [row] = await readRows(
      departmentRowSchema,
      client.from("profiles").select("department_code").eq("id", callerId).limit(1),
    );
    return row === undefined ? failed("unexpected") : { ok: true, data: row.department_code };
  });
}
