import {
  ApiExtraModels,
  ApiProperty,
  ApiPropertyOptional,
  getSchemaPath,
} from '@nestjs/swagger';
import { EnvironmentType } from '@prisma/client';
import type { EvaluationResult } from '../evaluation.service.js';

const EVALUATION_REASONS = [
  'FLAG_NOT_FOUND',
  'FLAG_DISABLED',
  'RULE_MATCH',
  'ROLLOUT_100',
  'ROLLOUT_0',
  'PERCENTAGE_ROLLOUT',
  'OUTSIDE_ROLLOUT',
] as const satisfies readonly EvaluationResult['reason'][];

export class EvaluationResultResponseDto implements EvaluationResult {
  @ApiProperty()
  flagKey: string;

  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ enum: EVALUATION_REASONS })
  reason: EvaluationResult['reason'];

  @ApiPropertyOptional()
  bucket?: number;

  @ApiPropertyOptional()
  matchedRuleId?: string;
}

export class EvaluateOneResponseDto extends EvaluationResultResponseDto {
  @ApiProperty({ enum: EnvironmentType })
  environment: EnvironmentType;
}

@ApiExtraModels(EvaluationResultResponseDto)
export class EvaluateBatchResponseDto {
  @ApiProperty({ enum: EnvironmentType })
  environment: EnvironmentType;

  @ApiProperty()
  userId: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: { $ref: getSchemaPath(EvaluationResultResponseDto) },
  })
  results: Record<string, EvaluationResultResponseDto>;
}
