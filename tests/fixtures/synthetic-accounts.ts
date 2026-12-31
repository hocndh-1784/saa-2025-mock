export type SyntheticAccount = {
  email: string;
  id: string;
  role: "user" | "admin";
};

const twoDigits = (value: number) => String(value).padStart(2, "0");

export const syntheticDepartmentCount = 50;
export const departmentsWithProfilesCount = 8;
export const sunnerCount = 39;

export const departmentCodes = Array.from(
  { length: syntheticDepartmentCount },
  (_, index) => `DEPT-${twoDigits(index + 1)}`,
);

export function syntheticAccountId(accountNumber: number): string {
  return `00000000-0000-4000-8000-${String(accountNumber).padStart(12, "0")}`;
}

const sunners: SyntheticAccount[] = Array.from({ length: sunnerCount }, (_, index) => ({
  email: `sunner-${twoDigits(index + 1)}@example.test`,
  id: syntheticAccountId(index + 1),
  role: "user",
}));

export const admin: SyntheticAccount = {
  email: "admin-01@example.test",
  id: syntheticAccountId(sunnerCount + 1),
  role: "admin",
};

export const syntheticAccounts: SyntheticAccount[] = [...sunners, admin];
export const userA = sunners[0];
export const userB = sunners[1];
