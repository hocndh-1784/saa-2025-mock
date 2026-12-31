import { departmentCodes, departmentsWithProfilesCount, syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { seededPublishedReceived } from "../../fixtures/synthetic-kudos-states";
import { localServiceRoleClient } from "./local-service-role-client";

// What the board tests know about the seed beyond the fixtures. The rules are
// read from scripts/lib/build-synthetic-accounts.mjs and synthetic-kudos-text.mjs,
// which a spec cannot import because Playwright loads specs as CommonJS.

const lastTwelveDigits = (id: string) => Number(id.slice(-12));
const twoDigits = (value: number) => String(value).padStart(2, "0");
const threeDigits = (value: number) => String(value).padStart(3, "0");

/** The first sentence of the body of a seeded kudos. No two seeded kudos share it. */
export const seededBodyMarker = (kudoId: string) => `Lời cảm ơn mẫu số ${threeDigits(lastTwelveDigits(kudoId))}.`;

/** The marker of the seeded kudos a card shows, or null when the text holds none. */
export const seededBodyMarkerIn = (text: string) => /Lời cảm ơn mẫu số \d{3}\./.exec(text)?.[0] ?? null;

export const accountNumberOf =(profileId: string) => lastTwelveDigits(profileId);

/** Account n sits in department ((n - 1) mod 8) + 1. */
export const departmentOfAccount = (accountNumber: number) =>
  departmentCodes[(accountNumber - 1) % departmentsWithProfilesCount];

export const departmentOfProfile = (profileId: string) => departmentOfAccount(accountNumberOf(profileId));

/** A seeded name is "Sunner", a generated given name and the account number in two digits. */
export const seededNamePattern = (accountNumber: number) => new RegExp(`Sunner \\S+ ${twoDigits(accountNumber)}(?!\\d)`);

export function publishedReceivedInDepartment(departmentCode: string): number {
  return Object.entries(seededPublishedReceived)
    .filter(([account]) => departmentOfAccount(Number(account)) === departmentCode)
    .reduce((sum, [, received]) => sum + received, 0);
}

export async function fullNameOf(profileId: string): Promise<string> {
  const { data, error } = await localServiceRoleClient()
    .from("profiles")
    .select("full_name")
    .eq("id", profileId)
    .single();
  const fullName: unknown = data?.full_name;
  if (error || typeof fullName !== "string") {
    throw new Error(`Could not read the name of the synthetic profile ${profileId}.`);
  }
  return fullName;
}

export const fullNameOfAccount = (accountNumber: number) => fullNameOf(syntheticAccountId(accountNumber));

/** Published kudos in the database right now. Other specs add and remove rows while this one runs. */
export async function livePublishedKudosCount(): Promise<number> {
  const { count, error } = await localServiceRoleClient()
    .from("kudos")
    .select("id", { count: "exact", head: true })
    .eq("status", "published");
  if (error || typeof count !== "number") {
    throw new Error("Could not count the published kudos.");
  }
  return count;
}

/** "HH:mm - MM/DD/YYYY" as digits that sort by time, or null when the text has another shape. */
export function sortableKudoTime(text: string): string | null {
  const parts = /^(\d{2}):(\d{2}) - (\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!parts) {
    return null;
  }
  const [, hour, minute, month, day, year] = parts;
  return `${year}${month}${day}${hour}${minute}`;
}
