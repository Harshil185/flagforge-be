import { RuleOperator } from '@prisma/client';
import * as crypto from 'crypto';

export interface EvaluatableRule {
  id: string;
  attribute: string;
  operator: RuleOperator;
  values: string[];
  priority: number;
}

/**
 * Deterministic SHA-256 bucketing: always maps (flagKey, userId) to 0..99.
 * Raising rolloutPercentage from 20% -> 50% keeps all existing 20% users enabled.
 */
export function computeBucket(flagKey: string, userId: string): number {
  const hash = crypto
    .createHash('sha256')
    .update(`${flagKey}:${userId}`)
    .digest('hex');

  const unsigned = parseInt(hash.slice(0, 8), 16);
  return unsigned % 100;
}

export function matchesRule(
  rule: EvaluatableRule,
  attributes: Record<string, string | number | boolean> = {},
): boolean {
  const rawVal = attributes[rule.attribute];
  if (rawVal === undefined || rawVal === null) return false;

  const actual = String(rawVal).toLocaleLowerCase();
  const targets = rule.values.map((v) => v.toLocaleLowerCase());

  switch (rule.operator) {
    case 'EQUALS':
      return targets.length > 0 && actual === targets[0];
    case 'IN':
      return targets.includes(actual);
    case 'ENDS_WITH':
      return targets.some((suffix) => actual.endsWith(suffix));
    default:
      return false;
  }
}
