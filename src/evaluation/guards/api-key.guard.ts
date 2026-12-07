import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { EnvironmentType } from '@prisma/client';
import * as crypto from 'crypto';
import { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface AuthenticatedEnv {
  id: string;
  projectId: string;
  type: EnvironmentType;
}

export interface RequestWithEnv extends Request {
  environment?: AuthenticatedEnv;
}

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithEnv>();
    const rawKey = req.headers['x-api-key'];

    if (!rawKey || typeof rawKey !== 'string') {
      throw new UnauthorizedException('Missing x-api-key header');
    }

    const apiKeyHash = crypto.createHash('sha256').update(rawKey.trim()).digest('hex');

    const env = await this.prisma.environment.findUnique({
      where: { apiKeyHash },
      select: { id: true, projectId: true, type: true },
    });

    if (!env) {
      throw new UnauthorizedException('Invalid environment API key');
    }

    req.environment = env;
    return true;
  }
}