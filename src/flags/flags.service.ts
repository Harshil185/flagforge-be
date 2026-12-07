import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EnvironmentType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateFlagDto } from './dto/create-flag.dto.js';
import { CreateRuleDto } from './dto/create-rule.dto.js';
import { UpdateFlagDto } from './dto/update-flag.dto.js';

@Injectable()
export class FlagsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseEnvType(raw: string): EnvironmentType {
    const upper = raw.toUpperCase() as EnvironmentType;
    if (!['DEVELOPMENT', 'STAGING', 'PRODUCTION'].includes(upper)) {
      throw new BadRequestException('envType must be DEVELOPMENT, STAGING, or PRODUCTION');
    }
    return upper;
  }

  private async resolveEnvironment(projectKey: string, envType: string) {
    const type = this.parseEnvType(envType);
    const project = await this.prisma.project.findUnique({ where: { key: projectKey } });
    if (!project) throw new NotFoundException(`Project "${projectKey}" not found`);

    const env = await this.prisma.environment.findUnique({
      where: { projectId_type: { projectId: project.id, type } },
    });
    if (!env) throw new NotFoundException(`Environment "${type}" not found`);
    return { project, env };
  }

  async createFlag(projectKey: string, envType: string, dto: CreateFlagDto, actor = 'admin') {
    const { project, env } = await this.resolveEnvironment(projectKey, envType);

    const existing = await this.prisma.featureFlag.findUnique({
      where: { environmentId_key: { environmentId: env.id, key: dto.key } },
    });
    if (existing) {
      throw new ConflictException(`Flag "${dto.key}" already exists in ${env.type}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const flag = await tx.featureFlag.create({
        data: {
          environmentId: env.id,
          key: dto.key,
          name: dto.name,
          description: dto.description,
          enabled: dto.enabled ?? false,
          rolloutPercentage: dto.rolloutPercentage ?? 100,
        },
        include: { rules: true },
      });

      await tx.auditLog.create({
        data: {
          projectId: project.id,
          action: 'FLAG_CREATED',
          entityType: 'FeatureFlag',
          entityId: flag.id,
          actor,
          metadata: {
            environment: env.type,
            key: flag.key,
            enabled: flag.enabled,
            rolloutPercentage: flag.rolloutPercentage,
          },
        },
      });

      return flag;
    });
  }

  async listFlags(projectKey: string, envType: string) {
    const { env } = await this.resolveEnvironment(projectKey, envType);
    return this.prisma.featureFlag.findMany({
      where: { environmentId: env.id },
      orderBy: { createdAt: 'desc' },
      include: { rules: { orderBy: { priority: 'asc' } } },
    });
  }

  async updateFlag(flagId: string, dto: UpdateFlagDto, actor = 'admin') {
    const existing = await this.prisma.featureFlag.findUnique({
      where: { id: flagId },
      include: { environment: true },
    });
    if (!existing) throw new NotFoundException(`Flag "${flagId}" not found`);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.featureFlag.update({
        where: { id: flagId },
        data: {
          enabled: dto.enabled ?? existing.enabled,
          rolloutPercentage: dto.rolloutPercentage ?? existing.rolloutPercentage,
          description: dto.description ?? existing.description,
        },
        include: { rules: { orderBy: { priority: 'asc' } } },
      });

      await tx.auditLog.create({
        data: {
          projectId: existing.environment.projectId,
          action: 'FLAG_UPDATED',
          entityType: 'FeatureFlag',
          entityId: updated.id,
          actor,
          metadata: {
            environment: existing.environment.type,
            key: updated.key,
            before: {
              enabled: existing.enabled,
              rolloutPercentage: existing.rolloutPercentage,
            },
            after: {
              enabled: updated.enabled,
              rolloutPercentage: updated.rolloutPercentage,
            },
          },
        },
      });

      return updated;
    });
  }

  async addRule(flagId: string, dto: CreateRuleDto, actor = 'admin') {
    const flag = await this.prisma.featureFlag.findUnique({
      where: { id: flagId },
      include: { environment: true },
    });
    if (!flag) throw new NotFoundException(`Flag "${flagId}" not found`);

    return this.prisma.$transaction(async (tx) => {
      const rule = await tx.flagRule.create({
        data: {
          flagId: flag.id,
          attribute: dto.attribute,
          operator: dto.operator,
          values: dto.values,
          priority: dto.priority ?? 1,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId: flag.environment.projectId,
          action: 'RULE_ADDED',
          entityType: 'FlagRule',
          entityId: rule.id,
          actor,
          metadata: {
            environment: flag.environment.type,
            flagKey: flag.key,
            attribute: rule.attribute,
            operator: rule.operator,
            values: rule.values,
          },
        },
      });

      return rule;
    });
  }

  async deleteRule(ruleId: string, actor = 'admin') {
    const rule = await this.prisma.flagRule.findUnique({
      where: { id: ruleId },
      include: { flag: { include: { environment: true } } },
    });
    if (!rule) throw new NotFoundException(`Rule "${ruleId}" not found`);

    await this.prisma.$transaction(async (tx) => {
      await tx.flagRule.delete({ where: { id: ruleId } });
      await tx.auditLog.create({
        data: {
          projectId: rule.flag.environment.projectId,
          action: 'RULE_DELETED',
          entityType: 'FlagRule',
          entityId: ruleId,
          actor,
          metadata: {
            environment: rule.flag.environment.type,
            flagKey: rule.flag.key,
            attribute: rule.attribute,
          },
        },
      });
    });

    return { deleted: true, ruleId };
  }
}