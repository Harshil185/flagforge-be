import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import express from 'express';
import { PrismaService } from './prisma/prisma.service.js';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@Controller()
export class AppController {
  constructor(
    // private readonly appService: AppService,
    private readonly prisma: PrismaService,
  ) {}

  // @Get()
  // getHello(): string {
  //   return this.appService.getHello();
  // }

  @Get()
  root(@Res() res: express.Response) {
    return res.redirect('/docs');
  }

  @Get('health')
  @ApiOperation({ summary: 'Check API uptime and PostgreSQL connectivity' })
  async health(@Res() res: express.Response) {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return res.status(HttpStatus.OK).json({
        status: 'ok',
        db: 'connected',
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('🚀 ~ AppController ~ health ~ error:', error);
      return res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        status: 'degraded',
        db: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
