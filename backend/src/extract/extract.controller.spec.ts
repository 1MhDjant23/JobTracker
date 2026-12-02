import { Test, TestingModule } from '@nestjs/testing';
import { ExtractController } from './extract.controller';
import { AiService } from 'src/ai/ai.service';
import { BadRequestException } from '@nestjs/common';

describe('ExtractController', () => {
  let controller: ExtractController;

  const mockAiService = {
    extractingInfoFromScreenshot: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExtractController],
      providers: [{ provide: AiService, useValue: mockAiService }],
    }).compile();

    controller = module.get<ExtractController>(ExtractController);
  });

  it('throws BadRequestException when no screenshots are uploaded', async () => {
    await expect(controller.upload([])).rejects.toThrow(BadRequestException);
    expect(mockAiService.extractingInfoFromScreenshot).not.toHaveBeenCalled();
  });

  it('extracts job info and returns ApiResponse', async () => {
    const extracted = { company: 'Acme', title: 'Engineer' };
    mockAiService.extractingInfoFromScreenshot.mockResolvedValue(extracted);

    const file = {
      buffer: Buffer.from('img'),
      mimetype: 'image/png',
    } as Express.Multer.File;

    const result = await controller.upload([file]);

    expect(mockAiService.extractingInfoFromScreenshot).toHaveBeenCalledWith(
      file.buffer,
      file.mimetype,
    );
    expect(result).toEqual({
      data: extracted,
      message: 'Job info extracted successfully',
    });
  });
});
