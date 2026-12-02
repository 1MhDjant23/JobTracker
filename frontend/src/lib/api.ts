import axios from 'axios';
import api from './axios';
import type {
  ApiResponse,
  ApplicationCard,
  ApplicationDetaill,
  ApplicationStatus,
  JobType,
  User,
} from '../../../packages/contracts/src';

export interface LoginResponseData {
  accessToken: string;
  user: User;
}

export interface SaveApplicationPayload {
  company: string;
  title: string;
  role: string;
  summary: string;
  jobType?: JobType;
  status?: ApplicationStatus;
  location?: string;
  companyEmail?: string;
  phone?: string;
  website?: string;
  postedAt?: string;
  deadline?: string;
  appliedAt?: string;
  salaryMin?: number;
  salaryMax?: number;
  sourceBoard?: string;
  requirements?: string[];
  notes?: string;
}

export type UpdateApplicationPayload = Partial<SaveApplicationPayload>;

export interface ExtractedJobInfo {
  company?: string | null;
  title?: string | null;
  summary?: string | null;
  phone?: string | null;
  companyEmail?: string | null;
  postedAt?: string | null;
  website?: string | null;
  role?: string | null;
  location?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  jobType?: JobType | null;
  deadline?: string | null;
  requirements?: string[] | null;
  sourceBoard?: string | null;
}

export function extractApiError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string | string[] }
      | undefined;
    if (Array.isArray(data?.message)) {
      return data.message[0] ?? fallback;
    }
    if (typeof data?.message === 'string' && data.message.trim().length > 0) {
      return data.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const authApi = {
  login: async (payload: { username: string; password: string }) => {
    const res = await api.post<ApiResponse<LoginResponseData>>(
      '/auth/login',
      payload,
    );
    return res.data.data;
  },
  register: async (payload: {
    username: string;
    email: string;
    password: string;
  }) => {
    const res = await api.post<ApiResponse<null>>('/auth/register', payload);
    return res.data;
  },
  refresh: async () => {
    const res = await api.post<ApiResponse<{ accessToken: string }>>(
      '/auth/refresh',
    );
    return res.data.data;
  },
  logout: async () => {
    const res = await api.post<ApiResponse<null>>('/auth/logout');
    return res.data;
  },
  getMe: async () => {
    const res = await api.get<ApiResponse<User>>('/auth/me');
    return res.data.data;
  },
};

export const applicationApi = {
  getAll: async () => {
    const res = await api.get<ApiResponse<ApplicationCard[]>>('/application');
    return res.data.data;
  },
  getOne: async (id: string) => {
    const res = await api.get<ApiResponse<ApplicationDetaill>>(
      `/application/${id}`,
    );
    return res.data.data;
  },
  create: async (payload: SaveApplicationPayload) => {
    const res = await api.post<ApiResponse<null>>('/application', payload);
    return res.data;
  },
  update: async (id: string, payload: UpdateApplicationPayload) => {
    const res = await api.patch<ApiResponse<null>>(
      `/application/${id}`,
      payload,
    );
    return res.data;
  },
  remove: async (id: string) => {
    const res = await api.delete<ApiResponse<null>>(`/application/${id}`);
    return res.data;
  },
};

export const extractApi = {
  extractFromScreenshot: async (file: File) => {
    const formData = new FormData();
    formData.append('screenshot', file);
    const res = await api.post<ApiResponse<ExtractedJobInfo>>(
      '/extract',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return res.data.data;
  },
};
