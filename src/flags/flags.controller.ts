import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateFlagDto } from './dto/create-flag.dto.js';
import { CreateRuleDto } from './dto/create-rule.dto.js';
import {
  FlagCreatedResponseDto,
  FlagRuleAddedResponseDto,
  FlagRuleDeletedResponseDto,
  FlagUpdatedResponseDto,
  FlagsListResponseDto,
} from './dto/flag-response.dto.js';
import { UpdateFlagDto } from './dto/update-flag.dto.js';
import { FlagsService } from './flags.service.js';

@ApiTags('Feature Flags & Rules')
@Controller('api')
export class FlagsController {
  constructor(private readonly flagsService: FlagsService) {}

  @Post('projects/:projectKey/environments/:envType/flags')
  @ApiOperation({
    summary: 'Create a feature flag inside a specific environment',
  })
  @ApiParam({ name: 'envType', enum: ['DEVELOPMENT', 'STAGING', 'PRODUCTION'] })
  @ApiResponse({ status: 201, type: FlagCreatedResponseDto })
  async createFlag(
    @Param('projectKey') projectKey: string,
    @Param('envType') envType: string,
    @Body() dto: CreateFlagDto,
    @Headers('x-actor') actor?: string,
  ): Promise<FlagCreatedResponseDto> {
    return {
      message: 'Feature flag created successfully',
      data: await this.flagsService.createFlag(
        projectKey,
        envType,
        dto,
        actor || 'admin',
      ),
    };
  }

  @Get('projects/:projectKey/environments/:envType/flags')
  @ApiOperation({
    summary: 'List all feature flags and targeting rules for an environment',
  })
  @ApiParam({ name: 'envType', enum: ['DEVELOPMENT', 'STAGING', 'PRODUCTION'] })
  @ApiResponse({ status: 200, type: FlagsListResponseDto })
  async listFlags(
    @Param('projectKey') projectKey: string,
    @Param('envType') envType: string,
  ): Promise<FlagsListResponseDto> {
    return {
      message: 'Feature flags fetched successfully',
      data: await this.flagsService.listFlags(projectKey, envType),
    };
  }

  @Patch('flags/:flagId')
  @ApiOperation({
    summary:
      'Toggle a flag or adjust rolloutPercentage (logs before/after diff)',
  })
  @ApiResponse({ status: 200, type: FlagUpdatedResponseDto })
  async updateFlag(
    @Param('flagId') flagId: string,
    @Body() dto: UpdateFlagDto,
    @Headers('x-actor') actor?: string,
  ): Promise<FlagUpdatedResponseDto> {
    return {
      message: 'Feature flag updated successfully',
      data: await this.flagsService.updateFlag(flagId, dto, actor || 'admin'),
    };
  }

  @Post('flags/:flagId/rules')
  @ApiOperation({
    summary: 'Add an attribute targeting rule to a feature flag',
  })
  @ApiResponse({ status: 201, type: FlagRuleAddedResponseDto })
  async addRule(
    @Param('flagId') flagId: string,
    @Body() dto: CreateRuleDto,
    @Headers('x-actor') actor?: string,
  ): Promise<FlagRuleAddedResponseDto> {
    return {
      message: 'Flag rule added successfully',
      data: await this.flagsService.addRule(flagId, dto, actor || 'admin'),
    };
  }

  @Delete('flags/rules/:ruleId')
  @ApiOperation({ summary: 'Delete a targeting rule from a feature flag' })
  @ApiResponse({ status: 200, type: FlagRuleDeletedResponseDto })
  async deleteRule(
    @Param('ruleId') ruleId: string,
    @Headers('x-actor') actor?: string,
  ): Promise<FlagRuleDeletedResponseDto> {
    return {
      message: 'Flag rule deleted successfully',
      data: await this.flagsService.deleteRule(ruleId, actor || 'admin'),
    };
  }
}
