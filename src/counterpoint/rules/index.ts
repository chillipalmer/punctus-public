/** The one table of rules (architecture.md §3). Order does not matter: findings are sorted. */
import type { Rule } from "../types";
import { cadenceRules } from "./cadence";
import { cantusRules } from "./cantus";
import { globalRules } from "./global";
import { melodyRules } from "./melody";
import { modeRules } from "./mode";
import { motionRules } from "./motion";
import { verticalRules } from "./vertical";

export const RULES: readonly Rule[] = [
  ...verticalRules,
  ...motionRules,
  ...melodyRules,
  ...globalRules,
  ...modeRules,
  ...cadenceRules,
  ...cantusRules,
];

export const RULES_BY_ID: ReadonlyMap<string, Rule> = new Map(RULES.map((r) => [r.id, r]));
