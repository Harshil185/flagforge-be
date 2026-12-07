import { ApiProperty } from '@nestjs/swagger';
import { RuleOperator } from '@prisma/client';

export class FlagRuleResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  flagId: string;

  @ApiProperty()
  attribute: string;

  @ApiProperty({ enum: RuleOperator })
  operator: RuleOperator;

  @ApiProperty({ type: [String] })
  values: string[];

  @ApiProperty()
  priority: number;

  @ApiProperty()
  createdAt: Date;
}

export class FeatureFlagResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  environmentId: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty()
  enabled: boolean;

  @ApiProperty()
  rolloutPercentage: number;

  @ApiProperty({ type: [FlagRuleResponseDto] })
  rules: FlagRuleResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class FlagCreatedResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: FeatureFlagResponseDto })
  data: FeatureFlagResponseDto;
}

export class FlagsListResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: [FeatureFlagResponseDto] })
  data: FeatureFlagResponseDto[];
}

export class FlagUpdatedResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: FeatureFlagResponseDto })
  data: FeatureFlagResponseDto;
}

export class FlagRuleAddedResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: FlagRuleResponseDto })
  data: FlagRuleResponseDto;
}

export class FlagRuleDeletionResponseDto {
  @ApiProperty()
  deleted: boolean;

  @ApiProperty()
  ruleId: string;
}

export class FlagRuleDeletedResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: FlagRuleDeletionResponseDto })
  data: FlagRuleDeletionResponseDto;
}
