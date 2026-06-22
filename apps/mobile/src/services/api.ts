import { API_BASE_URL } from '../constants/config';
import type { ApiResponse, Event, GenerationResult, GalleryItem, PaginatedResponse } from '@arae/shared';

class ApiClient {
  private baseUrl: string;
  private adminToken: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setAdminToken(token: string | null): void {
    this.adminToken = token;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
    timeoutMs = 30000
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.adminToken) {
      headers['Authorization'] = `Bearer ${this.adminToken}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      const data = (await response.json()) as ApiResponse<T>;

      if (!response.ok || !data.success) {
        throw new Error(data.error ?? `Request failed: ${response.status}`);
      }

      return data.data as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async getHealth() {
    return this.request<{ status: string }>('/api/health');
  }

  async getEvent(slug: string): Promise<Event> {
    return this.request<Event>(`/api/events/${slug}`);
  }

  async createSession(slug: string) {
    return this.request<{ sessionToken: string; sessionId: string; event: Event }>(
      `/api/events/${slug}/session`,
      { method: 'POST' }
    );
  }

  async generate(
    slug: string,
    payload: {
      sessionToken?: string;
      inputType: 'voice' | 'text';
      prompt?: string;
      transcript?: string;
      audioBase64?: string;
      audioMimeType?: string;
    }
  ): Promise<GenerationResult & { qrDataUrl: string }> {
    return this.request(
      `/api/events/${slug}/generate`,
      { method: 'POST', body: JSON.stringify(payload) },
      600000
    );
  }

  async getGallery(slug: string, page = 1, pageSize = 20) {
    return this.request<PaginatedResponse<GalleryItem>>(
      `/api/events/${slug}/gallery?page=${page}&pageSize=${pageSize}`
    );
  }

  async getShareContent(code: string) {
    return this.request(`/api/share/${code}`);
  }

  async trackDownload(eventId: string, sessionId: string, assetType: 'image' | 'video', assetId: string) {
    return this.request('/api/downloads', {
      method: 'POST',
      body: JSON.stringify({ eventId, sessionId, assetType, assetId }),
    });
  }

  // Admin
  async adminLogin(email: string, password: string) {
    return this.request<{ token: string; admin: { id: string; email: string; name: string; role: string } }>(
      '/api/admin/login',
      { method: 'POST', body: JSON.stringify({ email, password }) }
    );
  }

  async getAdminEvents() {
    return this.request<Event[]>('/api/admin/events');
  }

  async createEvent(event: Partial<Event>) {
    return this.request<Event>('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  }

  async updateEvent(id: string, updates: Partial<Event>) {
    return this.request<Event>(`/api/admin/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteEvent(id: string) {
    return this.request(`/api/admin/events/${id}`, { method: 'DELETE' });
  }

  async getEventAnalytics(eventId: string) {
    return this.request(`/api/admin/events/${eventId}/analytics`);
  }

  async getEventGallery(eventId: string) {
    return this.request(`/api/admin/events/${eventId}/gallery`);
  }

  async getSessions(eventId: string) {
    return this.request(`/api/admin/events/${eventId}/sessions`);
  }

  async getBlockedWords() {
    return this.request('/api/admin/moderation/blocked-words');
  }

  async addBlockedWord(word: string, category = 'custom') {
    return this.request('/api/admin/moderation/blocked-words', {
      method: 'POST',
      body: JSON.stringify({ word, category }),
    });
  }

  async deleteBlockedWord(id: string) {
    return this.request(`/api/admin/moderation/blocked-words/${id}`, { method: 'DELETE' });
  }

  async getStorageInfo() {
    return this.request<{ used_bytes: number; used_mb: number }>('/api/admin/storage');
  }

  async uploadFrame(eventId: string, formData: FormData) {
    const headers: Record<string, string> = {};
    if (this.adminToken) headers['Authorization'] = `Bearer ${this.adminToken}`;

    const response = await fetch(`${this.baseUrl}/api/admin/events/${eventId}/frames`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? 'Upload failed');
    return data.data;
  }
}

export const api = new ApiClient(API_BASE_URL);
