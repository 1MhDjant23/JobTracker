import { Test, TestingModule } from '@nestjs/testing';
import { ApplicationController } from './application.controller';
import { ApplicationService } from './application.service';
import { BadRequestException } from '@nestjs/common';

jest.mock('@nestjs/mapped-types', () => ({
  PartialType: <T>(cls: T): T => cls,
}));

describe('ApplicationController', () => {
  let controller: ApplicationController;

  const mockApplicationService = {
    save: jest.fn(),
    getApplications: jest.fn(),
    getOneApplication: jest.fn(),
    updateApplication: jest.fn(),
    deleteApplication: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ApplicationController],
      providers: [
        { provide: ApplicationService, useValue: mockApplicationService },
      ],
    }).compile();

    controller = module.get<ApplicationController>(ApplicationController);
  });

  it('throws BadRequestException when update is called with empty body', async () => {
    await expect(
      controller.update({ sub: 'user-1' }, 'app-1', {}),
    ).rejects.toThrow(BadRequestException);
    expect(mockApplicationService.updateApplication).not.toHaveBeenCalled();
  });

  it('returns applications wrapped in ApiResponse', async () => {
    const cards = [{ id: 'app-1', company: 'Acme' }];
    mockApplicationService.getApplications.mockResolvedValue(cards);

    const res = await controller.getApplications({ sub: 'user-1' });

    expect(res).toEqual({
      data: cards,
      message: 'Applications retrieved successfully',
    });
  });
});
