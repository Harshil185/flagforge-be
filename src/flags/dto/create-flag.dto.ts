import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class CreateFlagDto {
  @ApiProperty({ example: 'new-upi-checkout', description: 'Unique flag key within the environment' })
  @IsString()
  @Matches(/^[a-z0-9_-]{2,50}$/, {
    message: 'key must be 2–50 lowercase letters, numbers, hyphens, or underscores',
  })
  key!: string;

  @ApiProperty({ example: 'New UPI One-Tap Checkout' })
  @IsString()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: 'Gradual canary rollout of redesigned UPI payment flow' })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  description?: string;

  @ApiPropertyOptional({ example: true, default: false })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ example: 25, minimum: 0, maximum: 100, default: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  rolloutPercentage?: number;
}