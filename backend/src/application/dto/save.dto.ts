import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApplicationStatus, JobType } from '../../../generated/prisma/enums';
import { PartialType } from '@nestjs/mapped-types';

export class SaveApplicationDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3, { message: 'Company name must be at least 3 characters.' })
  @MaxLength(40, { message: 'Company name too long.' })
  company!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2, { message: 'Title must be at least 2 characters.' })
  @MaxLength(60, { message: 'Title too long.' })
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Summary must be at least 10 characters.' })
  @MaxLength(1000, { message: 'Summary too long.' })
  summary!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2, { message: 'Role must be at least 2 characters.' })
  @MaxLength(60, { message: 'Role too long.' })
  role!: string;

  @IsString()
  @IsOptional()
  @MinLength(2, { message: 'Location must be at least 2 characters.' })
  @MaxLength(60, { message: 'Location too long.' })
  location!: string;

  @IsEmail({}, { message: 'Invalid company email.' })
  @IsOptional()
  @MaxLength(100, { message: 'Company email too long.' })
  companyEmail?: string;

  @IsString()
  @IsOptional()
  @MinLength(7, { message: 'Phone number must be at least 7 characters.' })
  @MaxLength(25, { message: 'Phone number too long.' })
  phone?: string;

  @IsString()
  @IsOptional()
  @MinLength(4, { message: 'Website must be at least 4 characters.' })
  @MaxLength(500, { message: 'Website too long.' })
  website?: string;

  @IsEnum(JobType, { message: 'Invalid job type.' })
  @IsOptional()
  jobType?: JobType;

  @IsDateString({}, { message: 'Posted date must be a valid ISO date string.' })
  @IsOptional()
  postedAt?: string;

  @IsDateString({}, { message: 'Deadline must be a valid ISO date string.' })
  @IsOptional()
  deadline?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  requirements?: string[];

  @IsString()
  @IsOptional()
  @MinLength(2, { message: 'Source board must be at least 2 characters.' })
  @MaxLength(50, { message: 'Source board too long.' })
  sourceBoard?: string;

  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'Salary min must be at least 0.' })
  @Max(10000000, { message: 'Salary min too high.' })
  salaryMin?: number;

  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'Salary max must be at least 0.' })
  @Max(10000000, { message: 'Salary max too high.' })
  salaryMax?: number;
  // field managed by user, not extracted from screenshot
  @IsEnum(ApplicationStatus, { message: 'Invalid application status.' })
  @IsOptional()
  status?: ApplicationStatus;

  @IsDateString()
  @IsOptional()
  appliedAt?: string;

  @IsString()
  @IsOptional()
  @MaxLength(5000, { message: 'Notes too long.' })
  notes?: string;
}

export class UpdateApplicationDto extends PartialType(SaveApplicationDto) {}
