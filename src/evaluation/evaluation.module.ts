import { Module } from '@nestjs/common';
import { EvaluationController } from './evaluation.controller.js';
import { EvaluationService } from './evaluation.service.js';
import { ApiKeyGuard } from './guards/api-key.guard.js';

@Module({
  controllers: [EvaluationController],
  providers: [EvaluationService, ApiKeyGuard],
})
export class EvaluationModule {}