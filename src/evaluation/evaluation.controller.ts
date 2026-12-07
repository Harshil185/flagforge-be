import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentEnv } from './decorators/current-env.decorator.js';
import {
  EvaluateBatchResponseDto,
  EvaluateOneResponseDto,
} from './dto/evaluation-response.dto.js';
import { EvaluateFlagDto, BatchEvaluateDto } from './dto/evaluate-flag.dto.js';
import { EvaluationService } from './evaluation.service.js';
import { ApiKeyGuard } from './guards/api-key.guard.js';
import type { AuthenticatedEnv } from './guards/api-key.guard.js';

@ApiTags('Flag Evaluation (SDK Runtime)')
@ApiSecurity('env-api-key')
@UseGuards(ApiKeyGuard)
@Controller('api/evaluate')
export class EvaluationController {
  constructor(private readonly evaluationService: EvaluationService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Evaluate a single feature flag for a user context',
  })
  @ApiResponse({ status: HttpStatus.OK, type: EvaluateOneResponseDto })
  evaluateOne(
    @CurrentEnv() env: AuthenticatedEnv,
    @Body() dto: EvaluateFlagDto,
  ): Promise<EvaluateOneResponseDto> {
    return this.evaluationService.evaluateOne(env, dto);
  }

  @Post('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Evaluate multiple feature flags in a single SQL query',
  })
  @ApiResponse({ status: HttpStatus.OK, type: EvaluateBatchResponseDto })
  evaluateBatch(
    @CurrentEnv() env: AuthenticatedEnv,
    @Body() dto: BatchEvaluateDto,
  ): Promise<EvaluateBatchResponseDto> {
    return this.evaluationService.evaluateBatch(env, dto);
  }
}
