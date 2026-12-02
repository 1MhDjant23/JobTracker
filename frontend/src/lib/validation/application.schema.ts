import { z } from 'zod';

export const JOB_TYPES = [
  'FULL_TIME',
  'PART_TIME',
  'REMOTE',
  'HYBRID',
  'INTERNSHIP',
  'CONTRACT',
  'UNKNOWN',
] as const;

export const APPLICATION_STATUSES = [
  'SAVED',
  'APPLIED',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
] as const;

export const applicationSchema = z.object({
  company: z
    .string()
    .min(3, 'Company name must be at least 3 characters.')
    .max(40, 'Company name must be at most 40 characters.'),
  title: z
    .string()
    .min(2, 'Title must be at least 2 characters.')
    .max(60, 'Title must be at most 60 characters.'),
  role: z
    .string()
    .min(2, 'Role must be at least 2 characters.')
    .max(60, 'Role must be at most 60 characters.'),
  summary: z
    .string()
    .min(10, 'Summary must be at least 10 characters.')
    .max(1000, 'Summary must be at most 1000 characters.'),
  jobType: z.enum(JOB_TYPES),
  status: z.enum(APPLICATION_STATUSES),
  location: z
    .string()
    .max(60, 'Location must be at most 60 characters.')
    .optional()
    .or(z.literal('')),
  companyEmail: z
    .string()
    .email('Invalid company email.')
    .max(100, 'Company email too long.')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .max(25, 'Phone number must be at most 25 characters.')
    .optional()
    .or(z.literal('')),
  website: z
    .string()
    .max(500, 'Website URL too long.')
    .optional()
    .or(z.literal('')),
  postedAt: z.string().optional().or(z.literal('')),
  deadline: z.string().optional().or(z.literal('')),
  appliedAt: z.string().optional().or(z.literal('')),
  salaryMin: z
    .union([z.number().min(0).max(10000000), z.nan()])
    .optional(),
  salaryMax: z
    .union([z.number().min(0).max(10000000), z.nan()])
    .optional(),
  sourceBoard: z
    .string()
    .max(50, 'Source board must be at most 50 characters.')
    .optional()
    .or(z.literal('')),
  requirementsText: z.string().optional(),
  notes: z
    .string()
    .max(5000, 'Notes must be at most 5000 characters.')
    .optional()
    .or(z.literal('')),
});

export type ApplicationFormData = z.infer<typeof applicationSchema>;
