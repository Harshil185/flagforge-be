import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsObject, IsOptional, IsString } from 'class-validator';

export class EvaluateFlagDto {
  @ApiProperty({ example: 'new-upi-checkout' })
  @IsString()
  flagKey!: string;

  @ApiProperty({ example: 'user_42' })
  @IsString()
  userId!: string;

  @ApiPropertyOptional({
    example: { plan: 'pro', region: 'IN', email: 'harshil@company.com' },
  })
  @IsOptional()
  @IsObject()
  attributes?: Record<string, string | number | boolean>;
}

export class BatchEvaluateDto {
  @ApiProperty({ example: ['new-upi-checkout', 'dark-mode'], type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  flagKeys!: string[];

  @ApiProperty({ example: 'user_42' })
  @IsString()
  userId!: string;

  @ApiPropertyOptional({
    example: { plan: 'free', region: 'IN' },
  })
  @IsOptional()
  @IsObject()
  attributes?: Record<string, string | number | boolean>;
}