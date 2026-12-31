import { kudoBodyMaxDepth, kudoBodyMaxNodes, kudoBodyMaxSerializedBytes } from "./kudo-body-rules";
import { toRecord, type OwnRecord } from "./own-property-access";

export type KudoBodyParseBudget = { nodes: number; characters: number };

export function enterNode(value: unknown, depth: number, budget: KudoBodyParseBudget): OwnRecord | null {
  if (depth > kudoBodyMaxDepth) {
    return null;
  }
  budget.nodes += 1;
  return budget.nodes > kudoBodyMaxNodes ? null : toRecord(value);
}

export function spendCharacters(budget: KudoBodyParseBudget, count: number): boolean {
  budget.characters += count;
  return budget.characters <= kudoBodyMaxSerializedBytes;
}
