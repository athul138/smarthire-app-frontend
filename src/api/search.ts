import apiClient from './client';
import type { SearchResult } from '../types';

export interface SearchParams {
  query: string;
  limit?: number;
  minExperienceYears?: number;
  requiredSkills?: string[];
}

export const searchApi = {
  search: async (params: SearchParams): Promise<SearchResult[]> => {
    const { data } = await apiClient.post('/search', params);
    return data.data;
  },
};
