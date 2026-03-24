import apiClient from './client';
import type { Application, PaginatedResult } from '../types';

export const applicationsApi = {
  submit: async (formData: FormData): Promise<Application> => {
    const { data } = await apiClient.post('/applications', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  getAll: async (params: {
    page?: number;
    limit?: number;
    status?: string;
    email?: string;
  }): Promise<PaginatedResult<Application>> => {
    const { data } = await apiClient.get('/applications', { params });
    return data.data;
  },

  getById: async (id: string): Promise<Application> => {
    const { data } = await apiClient.get(`/applications/${id}`);
    return data.data;
  },

  getResumeUrl: async (id: string): Promise<string> => {
    const { data } = await apiClient.get(`/applications/${id}/resume-url`);
    return data.data;
  },
};
