import { Test, TestingModule } from '@nestjs/testing';
import { AiService } from './ai.service';
import { ConfigService } from '@nestjs/config';
import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

const mockGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: mockGenerateContent,
    },
  })),
}));

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn().mockReturnValue('fake-gemini-key'),
          },
        },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  it('parses valid JSON returned from Gemini', async () => {
    mockGenerateContent.mockResolvedValue({
      text: '{"company":"Acme","title":"Backend Engineer","jobType":"FULL_TIME"}',
    });

    const result = await service.extractingInfoFromScreenshot(
      Buffer.from('img'),
      'image/png',
    );

    expect(result).toEqual({
      company: 'Acme',
      title: 'Backend Engineer',
      jobType: 'FULL_TIME',
    });
  });

  it('throws UnprocessableEntityException when Gemini returns invalid JSON', async () => {
    mockGenerateContent.mockResolvedValue({
      text: 'not valid json',
    });

    await expect(
      service.extractingInfoFromScreenshot(Buffer.from('img'), 'image/png'),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('falls back through model cascade and throws ServiceUnavailableException when all models fail with 503', async () => {
    mockGenerateContent.mockRejectedValue({
      status: 503,
      message: 'high demand',
    });

    jest.spyOn(global, 'setTimeout').mockImplementation((cb: () => void) => {
      cb();
      return 0 as unknown as NodeJS.Timeout;
    });

    await expect(
      service.extractingInfoFromScreenshot(Buffer.from('img'), 'image/png'),
    ).rejects.toThrow(ServiceUnavailableException);

    // 1 initial + 3 retries on model 0, then 1 initial + 2 retries on model 1, then 1 initial + 2 retries on model 2 = 10 calls
    expect(mockGenerateContent).toHaveBeenCalledTimes(10);
  });
});
