import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RuleOperator } from '@prisma/client';
import { ArrayMinSize, IsArray, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateRuleDto {
  @ApiProperty({ example: 'plan', description: 'User context attribute (e.g. plan, region, email)' })
  @IsString()
  attribute!: string;

  @ApiProperty({ enum: RuleOperator, example: 'IN' })
  @IsEnum(RuleOperator)
  operator!: RuleOperator;

  @ApiProperty({ example: ['pro', 'enterprise'], type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  values!: string[];

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  priority?: number;
}