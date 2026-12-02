import type { JobType } from '../../../packages/contracts/src';

const JOB_TYPE_LABELS: Record<JobType, string> = {
  FULL_TIME: 'Full-Time',
  PART_TIME: 'Part-Time',
  REMOTE: 'Remote',
  HYBRID: 'Hybrid',
  INTERNSHIP: 'Internship',
  CONTRACT: 'Contract',
  UNKNOWN: 'Unspecified',
};

export function formatJobType(jobType: JobType): string {
  return JOB_TYPE_LABELS[jobType] ?? 'Unspecified';
}
