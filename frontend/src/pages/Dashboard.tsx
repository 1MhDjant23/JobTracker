import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  Calendar,
  LogOut,
  Plus,
  Search,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { applicationApi } from '../lib/api';
import { useAuth } from '../context/auth/useAuth';
import { StatusBadge } from '../components/StatusBadge';
import { ApplicationModal } from '../components/ApplicationModal';
import { ApplicationDetailModal } from '../components/ApplicationDetailModal';
import { APPLICATION_STATUSES } from '../lib/validation/application.schema';
import type {
  ApplicationDetaill,
  ApplicationStatus,
} from '../../../packages/contracts/src';

type FilterStatus = 'ALL' | ApplicationStatus;

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationDetaill | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  const {
    data: applications = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['applications'],
    queryFn: applicationApi.getAll,
  });

  const stats = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      SAVED: 0,
      APPLIED: 0,
      INTERVIEW: 0,
      OFFER: 0,
      REJECTED: 0,
    };
    for (const app of applications) {
      counts[app.status] = (counts[app.status] ?? 0) + 1;
    }
    return counts;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();
    return applications.filter((app) => {
      const matchesStatus =
        statusFilter === 'ALL' || app.status === statusFilter;
      const matchesQuery =
        !query ||
        app.company.toLowerCase().includes(query) ||
        app.title.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [applications, search, statusFilter]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-100">
              <Briefcase size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight uppercase text-slate-900 leading-none">
                JobTracker
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                Application Vault
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600">
                <UserIcon size={14} className="text-indigo-600" />
                <span>{user.username}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setIsCreateOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black uppercase tracking-wider hover:bg-indigo-600 transition-colors inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>Add Job</span>
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              title="Logout"
              className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <section className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Total
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {applications.length}
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Saved
            </p>
            <p className="text-2xl font-black text-slate-700 mt-1">
              {stats.SAVED}
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-500">
              Applied
            </p>
            <p className="text-2xl font-black text-indigo-600 mt-1">
              {stats.APPLIED}
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">
              Interviews
            </p>
            <p className="text-2xl font-black text-amber-600 mt-1">
              {stats.INTERVIEW}
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs col-span-2 sm:col-span-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">
              Offers
            </p>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              {stats.OFFER}
            </p>
          </div>
        </section>

        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company or job title..."
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-medium focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', ...APPLICATION_STATUSES] as FilterStatus[]).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer ${
                    statusFilter === status
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-500 border border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {status}
                </button>
              ),
            )}
          </div>
        </section>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 rounded-4xl bg-white border border-slate-100 p-6 animate-pulse space-y-4"
              >
                <div className="h-4 w-24 bg-slate-100 rounded-full" />
                <div className="h-6 w-3/4 bg-slate-100 rounded-lg" />
                <div className="h-4 w-1/2 bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="bg-white rounded-4xl border border-rose-100 p-10 text-center text-rose-600 font-bold text-sm">
            Failed to load your applications. Please refresh and try again.
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="bg-white rounded-[2.5rem] border border-slate-100 p-12 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600">
              <Sparkles size={24} />
            </div>
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
              {applications.length === 0
                ? 'No Applications Yet'
                : 'No Matching Results'}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {applications.length === 0
                ? 'Upload a job posting screenshot to auto-extract details with AI, or add one manually.'
                : 'Try adjusting your search query or status filter.'}
            </p>
            {applications.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditingApp(null);
                  setIsCreateOpen(true);
                }}
                className="px-6 py-3 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles size={15} />
                Scan First Job Post
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredApplications.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedAppId(app.id)}
                className="text-left bg-white rounded-4xl border border-slate-100 p-6 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-indigo-600 truncate">
                      <Building2 size={13} className="shrink-0" />
                      <span className="truncate">{app.company}</span>
                    </span>
                    <StatusBadge status={app.status} />
                  </div>

                  <h3 className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                    {app.title}
                  </h3>

                  {app.notes && (
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {app.notes}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-50 flex items-center justify-between text-[11px] font-bold text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={12} />
                    {new Date(app.createdAt).toLocaleDateString()}
                  </span>
                  <span className="text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity font-black uppercase tracking-wider">
                    View Details →
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      {isCreateOpen && (
        <ApplicationModal
          key={editingApp?.id ?? 'new'}
          isOpen={isCreateOpen}
          onClose={() => {
            setIsCreateOpen(false);
            setEditingApp(null);
          }}
          initialData={editingApp}
        />
      )}

      <ApplicationDetailModal
        applicationId={selectedAppId}
        onClose={() => setSelectedAppId(null)}
        onEdit={(app) => {
          setSelectedAppId(null);
          setEditingApp(app);
          setIsCreateOpen(true);
        }}
      />
    </div>
  );
}
