export type KudoFilters = { hashtagId: number | null; departmentCode: string | null };

export type KudoFilterOptions = {
  hashtagIds: readonly number[];
  departmentCodes: readonly string[];
};

export type KudoSearchParams = URLSearchParams | Record<string, string | string[] | undefined>;

const positiveIntegerPattern = /^[1-9][0-9]*$/;

function singleValue(searchParams: KudoSearchParams, key: string): string | null {
  if (searchParams instanceof URLSearchParams) {
    const values = searchParams.getAll(key);
    return values.length === 1 ? values[0] : null;
  }
  const value = Object.prototype.hasOwnProperty.call(searchParams, key) ? searchParams[key] : undefined;
  return typeof value === "string" ? value : null;
}

function knownHashtagId(value: string | null, known: readonly number[]): number | null {
  if (value === null || !positiveIntegerPattern.test(value)) {
    return null;
  }
  const id = Number(value);
  return Number.isSafeInteger(id) && known.includes(id) ? id : null;
}

function knownDepartmentCode(value: string | null, known: readonly string[]): string | null {
  return value !== null && known.includes(value) ? value : null;
}

export function parseKudoFilters(searchParams: KudoSearchParams, options: KudoFilterOptions): KudoFilters {
  return {
    hashtagId: knownHashtagId(singleValue(searchParams, "hashtag"), options.hashtagIds),
    departmentCode: knownDepartmentCode(singleValue(searchParams, "department"), options.departmentCodes),
  };
}

export function toggleFilterValue<T extends number | string>(current: T | null, clicked: T): T | null {
  return current === clicked ? null : clicked;
}
