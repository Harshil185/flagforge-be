import { Controller, Get, Post, Body, Patch, Param, Delete, Headers, Query } from '@nestjs/common';
import { ProjectsService } from './projects.service.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';

@ApiTags('Projects & Audit Logs')
@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a project and auto-provision dev/staging/prod environments with API keys',
  })
  async create(@Body() dto: CreateProjectDto, @Headers('x-actor') actor?: string) {
    return {
      message: 'Project created successfully',
      data: await this.projectsService.create(dto, actor || 'admin'),
    }
  }

  @Get()
  @ApiOperation({ summary: 'List all projects and their environments (API keys masked)' })
  async findAll() {
    return {
      message: 'Project list fetched successfully',
      data: await this.projectsService.findAll(),
    }
  }
  
  @Get(':projectKey/audit-logs')
  @ApiOperation({ summary: 'View chronological audit trail for a project' })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  async getAuditLogs(
    @Param('projectKey') projectKey: string,
    @Query('limit') limit?: string,
  ) {
    return {
      message: 'Audit trail fetched successfully',
      data: await this.projectsService.getAuditLogs(projectKey, Number(limit) || 50),
    }
  }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.projectsService.findOne(+id);
  // }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateProjectDto: UpdateProjectDto) {
  //   return this.projectsService.update(+id, updateProjectDto);
  // }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.projectsService.remove(+id);
  // }
}
