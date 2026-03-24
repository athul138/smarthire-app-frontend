import apiClient from './client';
import type { TokenResponse } from '../types';

export const authApi = {
  login: async (email: string, password: string): Promise<TokenResponse> => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    return data.data;
  },

  logout: async (refreshToken: string): Promise<void> => {
    await apiClient.post('/auth/logout', { refreshToken });
  },

  refresh: async (refreshToken: string): Promise<TokenResponse> => {
    const { data } = await apiClient.post('/auth/refresh', { refreshToken });
    return data.data;
  },

  getMe: async () => {
    const { data } = await apiClient.get('/users/me');
    return data.data;
  },
};
