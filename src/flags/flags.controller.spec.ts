import { Test, TestingModule } from '@nestjs/testing';
import { CreateFlagDto } from './dto/create-flag.dto.js';
import { CreateRuleDto } from './dto/create-rule.dto.js';
import { UpdateFlagDto } from './dto/update-flag.dto.js';
import { FlagsController } from './flags.controller.js';
import { FlagsService } from './flags.service.js';

describe('FlagsController', () => {
  let controller: FlagsController;

  const flagsService = {
    createFlag: vi.fn(),
    listFlags: vi.fn(),
    updateFlag: vi.fn(),
    addRule: vi.fn(),
    deleteRule: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [FlagsController],
      providers: [{ provide: FlagsService, useValue: flagsService }],
    }).compile();

    controller = module.get<FlagsController>(FlagsController);
  });

  it('wraps every flags response with a message and resolved data', async () => {
    const results = [
      { id: 'flag-1' },
      [{ id: 'flag-1' }],
      { id: 'flag-1', enabled: true },
      { id: 'rule-1' },
      { deleted: true, ruleId: 'rule-1' },
    ];

    flagsService.createFlag.mockResolvedValue(results[0]);
    flagsService.listFlags.mockResolvedValue(results[1]);
    flagsService.updateFlag.mockResolvedValue(results[2]);
    flagsService.addRule.mockResolvedValue(results[3]);
    flagsService.deleteRule.mockResolvedValue(results[4]);

    await expect(
      controller.createFlag('project', 'DEVELOPMENT', new CreateFlagDto()),
    ).resolves.toEqual({
      message: 'Feature flag created successfully',
      data: results[0],
    });
    await expect(controller.listFlags('project', 'DEVELOPMENT')).resolves.toEqual({
      message: 'Feature flags fetched successfully',
      data: results[1],
    });
    await expect(
      controller.updateFlag('flag-1', new UpdateFlagDto()),
    ).resolves.toEqual({
      message: 'Feature flag updated successfully',
      data: results[2],
    });
    await expect(
      controller.addRule('flag-1', new CreateRuleDto()),
    ).resolves.toEqual({
      message: 'Flag rule added successfully',
      data: results[3],
    });
    await expect(controller.deleteRule('rule-1')).resolves.toEqual({
      message: 'Flag rule deleted successfully',
      data: results[4],
    });
  });
});
