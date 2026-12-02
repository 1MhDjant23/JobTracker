import { Test, TestingModule } from '@nestjs/testing';
import { ApplicationService } from './application.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { ApplicationStatus, JobType } from '../../generated/prisma/enums';

describe('ApplicationService', () => {
  let service: ApplicationService;

  const mockPrisma = {
    application: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ApplicationService>(ApplicationService);
  });

  it('saves an application for the user', async () => {
    mockPrisma.application.create.mockResolvedValue({ id: 'app-1' });

    await service.save(
      {
        company: 'Acme Corp',
        title: 'Backend Engineer',
        role: 'Backend',
        summary: 'Build scalable APIs for our platform.',
        jobType: JobType.FULL_TIME,
        status: ApplicationStatus.SAVED,
        location: 'Remote',
      },
      'user-1',
    );

    expect(mockPrisma.application.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        company: 'Acme Corp',
        title: 'Backend Engineer',
        userId: 'user-1',
      }) as Record<string, unknown>,
    });
  });

  it('returns application cards for a user', async () => {
    const cards = [
      {
        id: 'app-1',
        company: 'Acme Corp',
        title: 'Backend Engineer',
        status: ApplicationStatus.SAVED,
        notes: null,
        createdAt: new Date(),
      },
    ];
    mockPrisma.application.findMany.mockResolvedValue(cards);

    const result = await service.getApplications('user-1');

    expect(result).toEqual(cards);
    expect(mockPrisma.application.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } }),
    );
  });

  it('returns one application or throws NotFoundException', async () => {
    const detail = {
      id: 'app-1',
      company: 'Acme Corp',
      title: 'Backend Engineer',
    };
    mockPrisma.application.findFirst.mockResolvedValueOnce(detail);

    await expect(service.getOneApplication('user-1', 'app-1')).resolves.toEqual(
      detail,
    );

    mockPrisma.application.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.getOneApplication('user-1', 'missing'),
    ).rejects.toThrow(NotFoundException);
  });

  it('updates an existing application or throws NotFoundException', async () => {
    mockPrisma.application.findFirst.mockResolvedValueOnce({ id: 'app-1' });
    mockPrisma.application.update.mockResolvedValueOnce({
      id: 'app-1',
      status: ApplicationStatus.APPLIED,
    });

    const updated = await service.updateApplication(
      { status: ApplicationStatus.APPLIED },
      'app-1',
      'user-1',
    );
    expect(updated).toEqual({
      id: 'app-1',
      status: ApplicationStatus.APPLIED,
    });

    mockPrisma.application.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.updateApplication(
        { status: ApplicationStatus.APPLIED },
        'missing',
        'user-1',
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes an existing application or throws NotFoundException', async () => {
    mockPrisma.application.findFirst.mockResolvedValueOnce({ id: 'app-1' });
    mockPrisma.application.delete.mockResolvedValueOnce({ id: 'app-1' });

    await expect(
      service.deleteApplication('app-1', 'user-1'),
    ).resolves.toBeUndefined();

    mockPrisma.application.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.deleteApplication('missing', 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });
});
