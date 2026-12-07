import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EvaluatableRule, matchesRule, computeBucket } from './bucketing.util.js';
import { EvaluateFlagDto, BatchEvaluateDto } from './dto/evaluate-flag.dto.js';
import { AuthenticatedEnv } from './guards/api-key.guard.js';

export interface EvaluationResult {
  flagKey: string;
  enabled: boolean;
  reason:
    | 'FLAG_NOT_FOUND'
    | 'FLAG_DISABLED'
    | 'RULE_MATCH'
    | 'ROLLOUT_100'
    | 'ROLLOUT_0'
    | 'PERCENTAGE_ROLLOUT'
    | 'OUTSIDE_ROLLOUT';
  bucket?: number;
  matchedRuleId?: string;
}

@Injectable()
export class EvaluationService {
  constructor(private readonly prisma: PrismaService) {}

  private evaluateInMemory(
    flagKey: string,
    flag: { enabled: boolean; rolloutPercentage: number; rules: EvaluatableRule[] } | undefined,
    userId: string,
    attributes?: Record<string, string | number | boolean>,
  ): EvaluationResult {
    if (!flag) {
      return { flagKey, enabled: false, reason: 'FLAG_NOT_FOUND' };
    }

    if (!flag.enabled) {
      return { flagKey, enabled: false, reason: 'FLAG_DISABLED' };
    }

    // 1. Check attribute targeting rules in ascending priority order
    for (const rule of flag.rules) {
      if (matchesRule(rule, attributes)) {
        return { flagKey, enabled: true, reason: 'RULE_MATCH', matchedRuleId: rule.id };
      }
    }

    // 2. Fallback to deterministic percentage rollout
    if (flag.rolloutPercentage >= 100) {
      return { flagKey, enabled: true, reason: 'ROLLOUT_100' };
    }
    if (flag.rolloutPercentage <= 0) {
      return { flagKey, enabled: false, reason: 'ROLLOUT_0' };
    }

    const bucket = computeBucket(flagKey, userId);
    const enabled = bucket < flag.rolloutPercentage;
    return {
      flagKey,
      enabled,
      reason: enabled ? 'PERCENTAGE_ROLLOUT' : 'OUTSIDE_ROLLOUT',
      bucket,
    };
  }

  async evaluateOne(env: AuthenticatedEnv, dto: EvaluateFlagDto) {
    const flag = await this.prisma.featureFlag.findUnique({
      where: { environmentId_key: { environmentId: env.id, key: dto.flagKey } },
      include: { rules: { orderBy: { priority: 'asc' } } },
    });

    return {
      environment: env.type,
      ...this.evaluateInMemory(dto.flagKey, flag ?? undefined, dto.userId, dto.attributes),
    };
  }

  // Fetches all requested flags in ONE SQL query (zero N+1 queries)
  async evaluateBatch(env: AuthenticatedEnv, dto: BatchEvaluateDto) {
    const flags = await this.prisma.featureFlag.findMany({
      where: {
        environmentId: env.id,
        key: { in: dto.flagKeys },
      },
      include: { rules: { orderBy: { priority: 'asc' } } },
    });

    const flagMap = new Map(flags.map((f) => [f.key, f]));

    const results: Record<string, EvaluationResult> = {};
    for (const key of dto.flagKeys) {
      results[key] = this.evaluateInMemory(key, flagMap.get(key), dto.userId, dto.attributes);
    }

    return {
      environment: env.type,
      userId: dto.userId,
      results,
    };
  }
}