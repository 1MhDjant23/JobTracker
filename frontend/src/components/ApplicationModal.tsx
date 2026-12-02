import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  APPLICATION_STATUSES,
  applicationSchema,
  JOB_TYPES,
  type ApplicationFormData,
} from '../lib/validation/application.schema';
import {
  applicationApi,
  extractApi,
  extractApiError,
  type SaveApplicationPayload,
} from '../lib/api';
import type { ApplicationDetaill } from '../../../packages/contracts/src';

interface ApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: ApplicationDetaill | null;
}

function toDateInputValue(value?: Date | string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function toIsoOrUndefined(value?: string): string | undefined {
  if (!value || !value.trim()) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function ApplicationModal({
  isOpen,
  onClose,
  initialData,
}: ApplicationModalProps) {
  const isEditing = Boolean(initialData);
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema),
    defaultValues: initialData
      ? {
          company: initialData.company,
          title: initialData.title,
          role: initialData.role,
          summary: initialData.summary,
          jobType: initialData.jobType,
          status: initialData.status,
          location: initialData.location ?? '',
          companyEmail: initialData.companyEmail ?? '',
          phone: initialData.phone ?? '',
          website: initialData.website ?? '',
          postedAt: toDateInputValue(initialData.postedAt),
          deadline: toDateInputValue(initialData.deadline),
          appliedAt: toDateInputValue(initialData.appliedAt),
          salaryMin: initialData.salaryMin ?? undefined,
          salaryMax: initialData.salaryMax ?? undefined,
          sourceBoard: (initialData.sourceBoard as string | null) ?? '',
          requirementsText: initialData.requirements?.join(', ') ?? '',
          notes: initialData.notes ?? '',
        }
      : {
          company: '',
          title: '',
          role: '',
          summary: '',
          jobType: 'FULL_TIME',
          status: 'SAVED',
          location: '',
          companyEmail: '',
          phone: '',
          website: '',
          postedAt: '',
          deadline: '',
          appliedAt: '',
          salaryMin: undefined,
          salaryMax: undefined,
          sourceBoard: '',
          requirementsText: '',
          notes: '',
        },
  });

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const extractMutation = useMutation({
    mutationFn: (file: File) => extractApi.extractFromScreenshot(file),
    onSuccess: (extracted) => {
      if (extracted.company) setValue('company', extracted.company);
      if (extracted.title) setValue('title', extracted.title);
      if (extracted.role) setValue('role', extracted.role);
      if (extracted.summary) setValue('summary', extracted.summary);
      if (extracted.location) setValue('location', extracted.location);
      if (extracted.companyEmail)
        setValue('companyEmail', extracted.companyEmail);
      if (extracted.phone) setValue('phone', extracted.phone);
      if (extracted.website) setValue('website', extracted.website);
      if (extracted.sourceBoard) setValue('sourceBoard', extracted.sourceBoard);
      if (extracted.jobType && JOB_TYPES.includes(extracted.jobType)) {
        setValue('jobType', extracted.jobType);
      }
      if (typeof extracted.salaryMin === 'number') {
        setValue('salaryMin', extracted.salaryMin);
      }
      if (typeof extracted.salaryMax === 'number') {
        setValue('salaryMax', extracted.salaryMax);
      }
      if (extracted.postedAt) {
        setValue('postedAt', toDateInputValue(extracted.postedAt));
      }
      if (extracted.deadline) {
        setValue('deadline', toDateInputValue(extracted.deadline));
      }
      if (Array.isArray(extracted.requirements)) {
        setValue('requirementsText', extracted.requirements.join(', '));
      }
      toast.success('Job details extracted from screenshot!');
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Could not extract info from image.'));
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload: SaveApplicationPayload) => {
      if (isEditing && initialData) {
        return applicationApi.update(initialData.id, payload);
      }
      return applicationApi.create(payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      if (initialData) {
        void queryClient.invalidateQueries({
          queryKey: ['application', initialData.id],
        });
      }
      toast.success(
        isEditing ? 'Application updated!' : 'Application saved to vault!',
      );
      onClose();
    },
    onError: (err) => {
      setServerError(extractApiError(err, 'Failed to save application.'));
    },
  });

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5MB.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const onSubmit = (data: ApplicationFormData) => {
    setServerError(null);
    const requirements = data.requirementsText
      ? data.requirementsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const payload: SaveApplicationPayload = {
      company: data.company.trim(),
      title: data.title.trim(),
      role: data.role.trim(),
      summary: data.summary.trim(),
      jobType: data.jobType,
      status: data.status,
      location: data.location?.trim() || undefined,
      companyEmail: data.companyEmail?.trim() || undefined,
      phone: data.phone?.trim() || undefined,
      website: data.website?.trim() || undefined,
      postedAt: toIsoOrUndefined(data.postedAt),
      deadline: toIsoOrUndefined(data.deadline),
      appliedAt: toIsoOrUndefined(data.appliedAt),
      salaryMin:
        typeof data.salaryMin === 'number' && !Number.isNaN(data.salaryMin)
          ? data.salaryMin
          : undefined,
      salaryMax:
        typeof data.salaryMax === 'number' && !Number.isNaN(data.salaryMax)
          ? data.salaryMax
          : undefined,
      sourceBoard: data.sourceBoard?.trim() || undefined,
      requirements,
      notes: data.notes?.trim() || undefined,
    };

    saveMutation.mutate(payload);
  };

  if (!isOpen) return null;

  const firstFieldError = Object.values(errors).find((e) => e?.message)?.message;
  const displayError = firstFieldError || serverError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-100 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-8 py-6 border-b border-slate-100">
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">
              {isEditing ? 'Edit Application' : 'New Job Application'}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {isEditing
                ? 'Update details or tracking status.'
                : 'Scan a job screenshot with AI or enter details manually.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto px-8 py-6 space-y-6">
          {!isEditing && (
            <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider text-slate-900">
                      AI Screenshot Parser
                    </p>
                    <p className="text-xs text-slate-500">
                      Upload a job post screenshot (PNG, JPG, WebP, max 5MB)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:border-indigo-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImagePlus size={15} />
                    {selectedFile ? 'Change Image' : 'Choose Image'}
                  </button>
                  {selectedFile && (
                    <button
                      type="button"
                      disabled={extractMutation.isPending}
                      onClick={() => extractMutation.mutate(selectedFile)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider hover:bg-indigo-700 disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {extractMutation.isPending ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          Extracting...
                        </>
                      ) : (
                        <>
                          <Sparkles size={14} />
                          Extract Info
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {previewUrl && (
                <div className="relative rounded-xl overflow-hidden border border-indigo-100 bg-white max-h-44 flex items-center justify-center">
                  <img
                    src={previewUrl}
                    alt="Job posting preview"
                    className="max-h-44 object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {displayError && (
            <div className="flex items-center gap-2.5 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700">
              <AlertCircle size={18} className="shrink-0" />
              <p className="text-xs font-bold">{displayError}</p>
            </div>
          )}

          <form
            id="application-form"
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Company *
                </label>
                <input
                  {...register('company')}
                  placeholder="Acme Corp"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Job Title *
                </label>
                <input
                  {...register('title')}
                  placeholder="Senior Backend Engineer"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Role *
                </label>
                <input
                  {...register('role')}
                  placeholder="Backend"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Job Type
                </label>
                <select
                  {...register('jobType')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                >
                  {JOB_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Status
                </label>
                <select
                  {...register('status')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                >
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Summary *
              </label>
              <textarea
                {...register('summary')}
                rows={3}
                placeholder="Key responsibilities and overview of the role..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Location
                </label>
                <input
                  {...register('location')}
                  placeholder="Remote / New York"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Salary Min
                </label>
                <input
                  type="number"
                  {...register('salaryMin', { valueAsNumber: true })}
                  placeholder="80000"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Salary Max
                </label>
                <input
                  type="number"
                  {...register('salaryMax', { valueAsNumber: true })}
                  placeholder="120000"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Company Email
                </label>
                <input
                  type="email"
                  {...register('companyEmail')}
                  placeholder="jobs@acme.com"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Website
                </label>
                <input
                  {...register('website')}
                  placeholder="https://acme.com/careers"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Source Board
                </label>
                <input
                  {...register('sourceBoard')}
                  placeholder="LinkedIn"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Posted Date
                </label>
                <input
                  type="date"
                  {...register('postedAt')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Deadline
                </label>
                <input
                  type="date"
                  {...register('deadline')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Applied Date
                </label>
                <input
                  type="date"
                  {...register('appliedAt')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Requirements (comma separated)
              </label>
              <input
                {...register('requirementsText')}
                placeholder="TypeScript, NestJS, PostgreSQL, Docker"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Personal Notes
              </label>
              <textarea
                {...register('notes')}
                rows={2}
                placeholder="Referral contact, interview prep notes..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-600 outline-none resize-y"
              />
            </div>
          </form>
        </div>

        <div className="flex items-center justify-end gap-3 px-8 py-5 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="application-form"
            disabled={saveMutation.isPending}
            className="px-6 py-3 rounded-xl bg-slate-900 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-600 disabled:opacity-60 transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              'Save Changes'
            ) : (
              'Save Application'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
