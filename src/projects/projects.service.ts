import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { EnvironmentType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import * as crypto from 'crypto';

const ENV_PREFIX: Record<EnvironmentType, string> = {
  DEVELOPMENT: 'ff_dev',
  STAGING: 'ff_stg',
  PRODUCTION: 'ff_prod',
};

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  private generateApiKey(type: EnvironmentType) {
    const rawKey = `${ENV_PREFIX[type]}_${crypto.randomBytes(16).toString('hex')}`;
    const apiKeyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const apiKeyPrefix = rawKey.slice(0, 14);
    return { rawKey, apiKeyHash, apiKeyPrefix };
  }

  async create(dto: CreateProjectDto, actor = 'admin') {
    const existing = await this.prisma.project.findUnique({
      where: { key: dto.key },
    });
    if (existing) {
      throw new ConflictException(
        `Project with key "${dto.key}" already exists`,
      );
    }

    const envTypes: EnvironmentType[] = [
      'DEVELOPMENT',
      'STAGING',
      'PRODUCTION',
    ];
    const generated = envTypes.map((type) => ({
      type,
      ...this.generateApiKey(type),
    }));

    // Atomic transaction: create project + 3 environments + audit log together
    const project = await this.prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          key: dto.key,
          name: dto.name,
          description: dto.description,
          environments: {
            create: generated.map((g) => ({
              type: g.type,
              apiKeyHash: g.apiKeyHash,
              apiKeyPrefix: g.apiKeyPrefix,
            })),
          },
        },
        include: { environments: true },
      });

      await tx.auditLog.create({
        data: {
          projectId: created.id,
          action: 'PROJECT_CREATED',
          entityType: 'Project',
          entityId: created.id,
          actor,
          metadata: { key: created.key, environments: envTypes },
        },
      });

      return created;
    });

    // Return plaintext API keys ONCE on creation (only SHA-256 hashes are stored in DB)
    return {
      id: project.id,
      key: project.key,
      name: project.name,
      description: project.description,
      environments: project.environments.map((env) => ({
        id: env.id,
        type: env.type,
        apiKey: generated.find((g) => g.type === env.type)!.rawKey,
      })),
    };
  }

  findAll() {
    return this.prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        environments: {
          select: { id: true, type: true, apiKeyPrefix: true, createdAt: true },
        },
      },
    });
  }

  async getAuditLogs(projectKey: string, limit = 50) {
    const project = await this.prisma.project.findUnique({
      where: { key: projectKey },
    });
    if (!project) {
      throw new NotFoundException(`Project "${projectKey}" not found`);
    }

    return this.prisma.auditLog.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
    });
  }

  findOne(id: number) {
    return `This action returns a #${id} project`;
  }

  update(id: number, updateProjectDto: UpdateProjectDto) {
    return `This action updates a #${id} project`;
  }

  remove(id: number) {
    return `This action removes a #${id} project`;
  }
}
