import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { apiClient, type ApiError } from '../services/api';
import type {
  ResearchCreatePayload,
  ResearchRunDetail,
  ResearchRunSummary,
  DashboardStats,
  BookmarkedFinding,
  QAMessage,
  ResearchStatusEvent,
  NotificationItem,
} from '../types';

// Relaxed option shapes: callers may pass only the fields they need.
type QueryOptions<T> = Omit<UseQueryOptions<T, ApiError, T, readonly unknown[]>, 'queryKey' | 'queryFn'>;
type MutationOptions<TData, TVars> = Omit<UseMutationOptions<TData, ApiError, TVars>, 'mutationFn'>;

// Query Keys
export const queryKeys = {
  stats: ['stats'] as const,
  notifications: (params?: { kind?: string; limit?: number }) => ['notifications', params] as const,
  runs: (params?: { search?: string; status?: string; limit?: number; offset?: number }) =>
    ['runs', params] as const,
  run: (id: string) => ['run', id] as const,
  bookmarks: (search?: string, limit?: number) => ['bookmarks', search, limit] as const,
  qaHistory: (runId: string) => ['qa', runId] as const,
  sources: (runId: string) => ['sources', runId] as const,
};

// Notifications
export function useNotifications(params?: { kind?: string; limit?: number }, options?: QueryOptions<NotificationItem[]>) {
  return useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: () => apiClient.listNotifications(params),
    refetchOnWindowFocus: true,
    ...options,
  });
}

// Dashboard
export function useStats(options?: QueryOptions<DashboardStats>) {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => apiClient.getStats(),
    ...options,
  });
}

// Research Runs
export function useRuns(params?: { search?: string; status?: string; limit?: number; offset?: number }, options?: QueryOptions<ResearchRunSummary[]>) {
  return useQuery({
    queryKey: queryKeys.runs(params),
    queryFn: () => apiClient.listResearch(params),
    ...options,
  });
}

export function useRun(id: string, options?: QueryOptions<ResearchRunDetail>) {
  return useQuery({
    queryKey: queryKeys.run(id),
    queryFn: () => apiClient.getResearch(id),
    enabled: !!id,
    ...options,
  });
}

export function useCreateRun(options?: MutationOptions<ResearchRunDetail, ResearchCreatePayload>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiClient.createResearch(payload),
    onSuccess: (newRun) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stats });
      queryClient.invalidateQueries({ queryKey: queryKeys.runs() });
      queryClient.setQueryData(queryKeys.run(newRun.id), newRun);
    },
    ...options,
  });
}

export function useDeleteRun(options?: MutationOptions<void, string>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.deleteResearch(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stats });
      queryClient.invalidateQueries({ queryKey: queryKeys.runs() });
      queryClient.removeQueries({ queryKey: queryKeys.run(id) });
    },
    ...options,
  });
}

export function useRetryRun(options?: MutationOptions<ResearchRunDetail, string>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.retryResearch(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stats });
      queryClient.invalidateQueries({ queryKey: queryKeys.runs() });
      queryClient.invalidateQueries({ queryKey: queryKeys.run(id) });
    },
    ...options,
  });
}

// Q&A
export function useQAHistory(runId: string, options?: QueryOptions<QAMessage[]>) {
  return useQuery({
    queryKey: queryKeys.qaHistory(runId),
    queryFn: () => apiClient.getQAHistory(runId),
    enabled: !!runId,
    ...options,
  });
}

export function useAskQuestion(runId: string, options?: MutationOptions<QAMessage, string>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (question) => apiClient.askQuestion(runId, question),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.qaHistory(runId) });
    },
    ...options,
  });
}

// Bookmarks
export function useBookmarks(search?: string, limit?: number, options?: QueryOptions<BookmarkedFinding[]>) {
  return useQuery({
    queryKey: queryKeys.bookmarks(search, limit),
    queryFn: () => apiClient.listBookmarks(search, limit),
    ...options,
  });
}

export function useCreateBookmark(runId: string, options?: MutationOptions<BookmarkedFinding, { quote_text: string; section_title?: string; source_url?: string; notes?: string }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiClient.bookmarkFinding(runId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bookmarks() });
      queryClient.invalidateQueries({ queryKey: queryKeys.run(runId) });
    },
    ...options,
  });
}

export function useDeleteBookmark(options?: MutationOptions<void, string>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.deleteBookmark(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bookmarks() });
    },
    ...options,
  });
}

// Sources
export function useSources(runId: string, options?: QueryOptions<ResearchRunDetail['sources']>) {
  return useQuery({
    queryKey: queryKeys.sources(runId),
    queryFn: async () => {
      const run = await apiClient.getResearch(runId);
      return run.sources || [];
    },
    enabled: !!runId,
    ...options,
  });
}

// Exports
export function useExportPdf(runId: string) {
  return apiClient.getExportPdfUrl(runId);
}

export function useExportMarkdown(runId: string) {
  return apiClient.getExportMarkdownUrl(runId);
}

// SSE Subscription Hook
export function useResearchStream(
  runId: string,
  onEvent: (event: ResearchStatusEvent) => void,
  onError?: (err: Error) => void,
  enabled = true
) {
  return {
    subscribe: () => {
      if (!enabled || !runId) return () => {};
      return apiClient.subscribeToEvents(runId, onEvent, onError);
    },
    closeAll: () => apiClient.closeAllStreams(),
  };
}