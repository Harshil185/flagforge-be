import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'checkout-app', description: 'Unique lowercase slug for the project' })
  @IsString()
  @Matches(/^[a-z0-9-]{3,40}$/, {
    message: 'key must be 3–40 lowercase letters, numbers, or hyphens',
  })
  key!: string;

  @ApiProperty({ example: 'Checkout Platform' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional({ example: 'Core e-commerce checkout and payments service' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;
}
