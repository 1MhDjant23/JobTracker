import { GoogleGenAI } from '@google/genai';
import {
  BadGatewayException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AiService {
  private ai: GoogleGenAI;
  private readonly logger = new Logger(AiService.name);
  private readonly modelCascade = [
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
  ];
  constructor(private readonly confgService: ConfigService) {
    const apiKey = confgService.getOrThrow<string>('GEM_API_KEY');
    this.ai = new GoogleGenAI({ apiKey });
  }

  private extractErrorInfo(error: unknown): {
    status?: number;
    message: string;
  } {
    if (error && typeof error === 'object') {
      const errObj = error as { status?: unknown; message?: unknown };
      return {
        status: typeof errObj.status === 'number' ? errObj.status : undefined,
        message:
          typeof errObj.message === 'string'
            ? errObj.message
            : JSON.stringify(errObj),
      };
    }
    return { message: String(error) };
  }

  private async retryOperation<T>(
    operation: (model: string) => Promise<T>,
    retries: number = 3,
    delay: number = 1500,
    modelIndex: number = 0,
  ): Promise<T> {
    const model = this.modelCascade[modelIndex];
    try {
      return await operation(model);
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      const { status, message } = this.extractErrorInfo(error);
      this.logger.warn(
        `Gemini request failed on model ${model} (status=${status ?? 'unknown'}): ${message}`,
      );

      const isOverloaded = status === 503 || message.includes('high demand');
      const isRateLimited = status === 429;

      if (isOverloaded || isRateLimited) {
        if (retries > 0) {
          this.logger.warn(
            `Gemini ${isRateLimited ? 'rate limited (429)' : 'overloaded (503)'}. Retrying in ${delay}ms... (${retries} attempts left)`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          return this.retryOperation(
            operation,
            retries - 1,
            delay * 2,
            modelIndex,
          );
        }
        if (modelIndex + 1 < this.modelCascade.length) {
          const nextModel = this.modelCascade[modelIndex + 1];
          this.logger.warn(`Switching to next model in cascade: ${nextModel}`);
          return this.retryOperation(operation, 2, 1500, modelIndex + 1);
        }
        throw new ServiceUnavailableException(
          'AI extraction service is currently unavailable. Please try again later.',
        );
      }

      throw new BadGatewayException(
        'Failed to extract job information from screenshot.',
      );
    }
  }

  async extractingInfoFromScreenshot(
    buffer: Buffer,
    mimetype: string = 'image/jpg',
  ): Promise<Record<string, unknown>> {
    const imagePart = {
      inlineData: {
        data: buffer.toString('base64'),
        mimeType: mimetype,
      },
    };
    const prompt = `
    You are a job post parser. Extract the following fields from this
    job posting screenshot and return ONLY valid JSON, no markdown:
    {
    "company": "string or null",
    "title": "string or null",
    "summary": "clear and detailled description of the job posting as string",
    "phone": "string or null",
    "companyEmail": "string or null",
    "postedAt": "ISO date string or null",
    "website": "string or null",
    "role": "string or null",
    "location": "string or null",
    "salaryMin": "number or null",
    "salaryMax": "number or null",
    "jobType": "FULL_TIME|PART_TIME|CONTRACT|INTERNSHIP|REMOTE|HYBRID|UNKNOWN",
    "deadline": "ISO date string or null",
    "requirements": ["array of skills/requirements strings"],
    "sourceBoard": "linkedin|indeed|glassdoor|other|unknown"
    }
    If a field is not visible in the screenshot, return null for that field.`;
    return this.retryOperation(async (model) => {
      const response = await this.ai.models.generateContent({
        model,
        contents: [imagePart, { text: prompt }],
        config: {
          responseMimeType: 'application/json',
        },
      });
      const rawText = response.text?.trim();
      if (!rawText) {
        return {};
      }
      const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
      try {
        return JSON.parse(cleaned) as Record<string, unknown>;
      } catch {
        this.logger.error(`Invalid JSON returned from Gemini: ${rawText}`);
        throw new UnprocessableEntityException(
          'Could not parse extracted job information.',
        );
      }
    });
  }
}
