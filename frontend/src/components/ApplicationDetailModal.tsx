import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { applicationApi, extractApiError } from '../lib/api';
import { StatusBadge } from './StatusBadge';
import { formatJobType } from '../lib/format';
import { APPLICATION_STATUSES } from '../lib/validation/application.schema';
import type {
  ApplicationDetaill,
  ApplicationStatus,
} from '../../../packages/contracts/src';

interface ApplicationDetailModalProps {
  applicationId: string | null;
  onClose: () => void;
  onEdit: (application: ApplicationDetaill) => void;
}

function formatDate(date?: Date | string | null): string | null {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function ApplicationDetailModal({
  applicationId,
  onClose,
  onEdit,
}: ApplicationDetailModalProps) {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: app, isLoading, isError } = useQuery({
    queryKey: ['application', applicationId],
    queryFn: () => applicationApi.getOne(applicationId!),
    enabled: Boolean(applicationId),
  });

  const statusMutation = useMutation({
    mutationFn: (status: ApplicationStatus) =>
      applicationApi.update(applicationId!, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({
        queryKey: ['application', applicationId],
      });
      toast.success('Status updated!');
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to update status.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => applicationApi.remove(applicationId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Application deleted.');
      setConfirmDelete(false);
      onClose();
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to delete application.'));
    },
  });

  if (!applicationId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-start justify-between px-8 py-6 border-b border-slate-100">
          <div className="space-y-1">
            {app ? (
              <>
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-indigo-600">
                  <Building2 size={14} />
                  <span>{app.company}</span>
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                  {app.title}
                </h3>
              </>
            ) : (
              <h3 className="text-lg font-black text-slate-900 uppercase">
                Application Details
              </h3>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmDelete(false);
              onClose();
            }}
            aria-label="Close detail modal"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto px-8 py-6 space-y-6">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 size={28} className="animate-spin text-indigo-600" />
              <p className="text-xs font-bold uppercase tracking-widest">
                Loading details...
              </p>
            </div>
          ) : isError || !app ? (
            <div className="py-12 text-center text-rose-600 text-sm font-bold">
              Could not load application details.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <StatusBadge status={app.status} />
                  <span className="text-xs font-bold text-slate-500 inline-flex items-center gap-1">
                    <Briefcase size={14} />
                    {formatJobType(app.jobType)}
                  </span>
                  {app.location && (
                    <span className="text-xs font-bold text-slate-500 inline-flex items-center gap-1">
                      <MapPin size={14} />
                      {app.location}
                    </span>
                  )}
                </div>

                <select
                  aria-label="Quick status update"
                  value={app.status}
                  disabled={statusMutation.isPending}
                  onChange={(e) =>
                    statusMutation.mutate(e.target.value as ApplicationStatus)
                  }
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 outline-none focus:border-indigo-600 cursor-pointer"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      Move to {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
                  Role & Summary
                </h4>
                <p className="text-xs font-bold text-indigo-600 mb-1.5">
                  Role: {app.role}
                </p>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {app.summary}
                </p>
              </div>

              {(app.salaryMin !== null || app.salaryMax !== null) && (
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <DollarSign size={16} className="text-emerald-600" />
                  <span>
                    {app.salaryMin != null ? `$${app.salaryMin.toLocaleString()}` : '—'}
                    {' – '}
                    {app.salaryMax != null ? `$${app.salaryMax.toLocaleString()}` : '—'}
                  </span>
                </div>
              )}

              {app.requirements && app.requirements.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
                    Requirements
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {app.requirements.map((req, idx) => (
                      <span
                        key={`${req}-${idx}`}
                        className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                      >
                        {req}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                {app.companyEmail && (
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="text-slate-400" />
                    <span>{app.companyEmail}</span>
                  </div>
                )}
                {app.phone && (
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400" />
                    <span>{app.phone}</span>
                  </div>
                )}
                {app.website && (
                  <a
                    href={
                      app.website.startsWith('http')
                        ? app.website
                        : `https://${app.website}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-indigo-600 hover:underline font-bold"
                  >
                    <ExternalLink size={14} />
                    <span className="truncate">{app.website}</span>
                  </a>
                )}
                {app.sourceBoard && (
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-400">Source:</span>
                    <span className="capitalize">{String(app.sourceBoard)}</span>
                  </div>
                )}
                {formatDate(app.postedAt) && (
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-slate-400" />
                    <span>Posted: {formatDate(app.postedAt)}</span>
                  </div>
                )}
                {formatDate(app.deadline) && (
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-rose-400" />
                    <span>Deadline: {formatDate(app.deadline)}</span>
                  </div>
                )}
                {formatDate(app.appliedAt) && (
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-indigo-400" />
                    <span>Applied: {formatDate(app.appliedAt)}</span>
                  </div>
                )}
              </div>

              {app.notes && (
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                  <h4 className="text-[11px] font-black text-amber-700 uppercase tracking-widest mb-1">
                    Notes
                  </h4>
                  <p className="text-xs text-slate-700 whitespace-pre-line">
                    {app.notes}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {app && (
          <div className="flex items-center justify-between px-8 py-5 border-t border-slate-100 bg-slate-50/50">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-rose-600">
                  Confirm delete?
                </span>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate()}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-black uppercase tracking-wider hover:bg-rose-700 cursor-pointer"
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Yes, Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-4 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                Delete
              </button>
            )}

            <button
              type="button"
              onClick={() => onEdit(app)}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-600 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Pencil size={14} />
              Edit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
