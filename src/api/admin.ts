import apiClient from './client';
import type { DashboardStats, AuditLog, PaginatedResult } from '../types';

export const adminApi = {
  getStats: async (): Promise<DashboardStats> => {
    const { data } = await apiClient.get('/admin/stats');
    return data.data;
  },

  getAuditLogs: async (params: {
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<AuditLog>> => {
    const { data } = await apiClient.get('/audit', { params });
    return data.data;
  },
};
