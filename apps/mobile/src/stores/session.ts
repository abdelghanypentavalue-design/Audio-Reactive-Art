import { create } from 'zustand';
import type { Event, GenerationResult } from '@arae/shared';

interface SessionState {
  event: Event | null;
  sessionToken: string | null;
  sessionId: string | null;
  generationResult: (GenerationResult & { qrDataUrl: string }) | null;
  isGenerating: boolean;
  error: string | null;

  setEvent: (event: Event) => void;
  setSession: (token: string, id: string) => void;
  setGenerationResult: (result: GenerationResult & { qrDataUrl: string }) => void;
  setGenerating: (value: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  event: null,
  sessionToken: null,
  sessionId: null,
  generationResult: null,
  isGenerating: false,
  error: null,

  setEvent: (event) => set({ event }),
  setSession: (sessionToken, sessionId) => set({ sessionToken, sessionId }),
  setGenerationResult: (generationResult) => set({ generationResult, isGenerating: false }),
  setGenerating: (isGenerating) => set({ isGenerating, error: null }),
  setError: (error) => set({ error, isGenerating: false }),
  reset: () =>
    set({
      sessionToken: null,
      sessionId: null,
      generationResult: null,
      isGenerating: false,
      error: null,
    }),
}));

interface AdminState {
  token: string | null;
  admin: { id: string; email: string; name: string; role: string } | null;
  setAuth: (token: string, admin: AdminState['admin']) => void;
  logout: () => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  token: null,
  admin: null,
  setAuth: (token, admin) => set({ token, admin }),
  logout: () => set({ token: null, admin: null }),
}));
