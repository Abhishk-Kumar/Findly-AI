import axios, { AxiosError } from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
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

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

class ApiClient {
  private client: AxiosInstance;
  private eventSources: Map<string, EventSource> = new Map();

  constructor() {
    this.client = axios.create({
      baseURL: `${API_BASE_URL}/api`,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        const body = error.response?.data as { message?: string } | undefined;
        const message = body?.message || error.message || 'An unexpected error occurred';
        return Promise.reject(new ApiError(message, error.response?.status, error));
      }
    );
  }

  // Research Runs
  async createResearch(payload: ResearchCreatePayload): Promise<ResearchRunDetail> {
    const res = await this.client.post<ResearchRunDetail>('/research', payload);
    return res.data;
  }

  async getResearch(id: string): Promise<ResearchRunDetail> {
    const res = await this.client.get<ResearchRunDetail>(`/research/${id}`);
    return res.data;
  }

  async listResearch(params?: { search?: string; status?: string; limit?: number; offset?: number }): Promise<ResearchRunSummary[]> {
    const res = await this.client.get<ResearchRunSummary[]>('/research', { params });
    return res.data;
  }

  async deleteResearch(id: string): Promise<void> {
    await this.client.delete(`/research/${id}`);
  }

  async retryResearch(id: string): Promise<ResearchRunDetail> {
    const res = await this.client.post<ResearchRunDetail>(`/research/${id}/retry`);
    return res.data;
  }

  // Grounded Q&A
  async askQuestion(runId: string, question: string): Promise<QAMessage> {
    const res = await this.client.post<QAMessage>(`/research/${runId}/qa`, { question });
    return res.data;
  }

  async getQAHistory(runId: string): Promise<QAMessage[]> {
    const res = await this.client.get<QAMessage[]>(`/research/${runId}/qa`);
    return res.data;
  }

  // Bookmarking Findings
  async bookmarkFinding(
    runId: string,
    payload: { quote_text: string; section_title?: string; source_url?: string; notes?: string }
  ): Promise<BookmarkedFinding> {
    const res = await this.client.post<BookmarkedFinding>(`/research/${runId}/bookmarks`, payload);
    return res.data;
  }

  async listBookmarks(search?: string, limit?: number): Promise<BookmarkedFinding[]> {
    const res = await this.client.get<BookmarkedFinding[]>('/bookmarks', { params: { search, limit } });
    return res.data;
  }

  async deleteBookmark(bookmarkId: string): Promise<void> {
    await this.client.delete(`/bookmarks/${bookmarkId}`);
  }

  // Notifications (derived from real run state transitions)
  async listNotifications(params?: { kind?: string; limit?: number }): Promise<NotificationItem[]> {
    const res = await this.client.get<NotificationItem[]>('/notifications', { params });
    return res.data;
  }

  // Dashboard Metrics
  async getStats(): Promise<DashboardStats> {
    const res = await this.client.get<DashboardStats>('/stats');
    return res.data;
  }

  // Exports
  getExportPdfUrl(runId: string): string {
    return `${API_BASE_URL}/api/research/${runId}/export/pdf`;
  }

  getExportMarkdownUrl(runId: string): string {
    return `${API_BASE_URL}/api/research/${runId}/export/md`;
  }

  // SSE Stream Listener
  subscribeToEvents(
    runId: string,
    onEvent: (event: ResearchStatusEvent) => void,
    onError?: (err: Error) => void
  ): () => void {
    const existing = this.eventSources.get(runId);
    if (existing) {
      existing.close();
    }

    const eventSource = new EventSource(`${API_BASE_URL}/api/research/${runId}/stream`);

    eventSource.onmessage = (event) => {
      try {
        const data: ResearchStatusEvent = JSON.parse(event.data);
        onEvent(data);
        if (data.status === 'completed' || data.status === 'failed') {
          eventSource.close();
          this.eventSources.delete(runId);
        }
      } catch {
        console.error('Failed to parse SSE payload');
      }
    };

    eventSource.onerror = () => {
      if (onError) onError(new Error('SSE connection error'));
      eventSource.close();
      this.eventSources.delete(runId);
    };

    this.eventSources.set(runId, eventSource);

    return () => {
      eventSource.close();
      this.eventSources.delete(runId);
    };
  }

  // Cleanup all event sources
  closeAllStreams(): void {
    this.eventSources.forEach((es) => es.close());
    this.eventSources.clear();
  }
}

export class ApiError extends Error {
  readonly status?: number;
  readonly underlying?: Error;

  constructor(message: string, status?: number, cause?: Error) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.underlying = cause;
  }
}

export const apiClient = new ApiClient();

// Backward-compatible alias
export const apiService = apiClient;