import { ApiProperty } from '@nestjs/swagger';
import { EnvironmentType, Prisma } from '@prisma/client';

export class CreatedProjectEnvironmentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: EnvironmentType })
  type: EnvironmentType;

  @ApiProperty()
  apiKey: string;
}

export class CreatedProjectDataResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ type: [CreatedProjectEnvironmentResponseDto] })
  environments: CreatedProjectEnvironmentResponseDto[];
}

export class ProjectCreatedResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: CreatedProjectDataResponseDto })
  data: CreatedProjectDataResponseDto;
}

export class ProjectEnvironmentSummaryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: EnvironmentType })
  type: EnvironmentType;

  @ApiProperty()
  apiKeyPrefix: string;

  @ApiProperty()
  createdAt: Date;
}

export class ProjectSummaryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ type: [ProjectEnvironmentSummaryResponseDto] })
  environments: ProjectEnvironmentSummaryResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class ProjectListResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: [ProjectSummaryResponseDto] })
  data: ProjectSummaryResponseDto[];
}

export class AuditLogResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  projectId: string;

  @ApiProperty()
  action: string;

  @ApiProperty()
  entityType: string;

  @ApiProperty()
  entityId: string;

  @ApiProperty()
  actor: string;

  @ApiProperty({ type: Object, nullable: true })
  metadata: Prisma.JsonValue | null;

  @ApiProperty()
  createdAt: Date;
}

export class ProjectAuditLogsResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: [AuditLogResponseDto] })
  data: AuditLogResponseDto[];
}
