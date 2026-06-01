import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ActiveSession {
  topicId: string;
  topicTitle: string;
  roadmapId: string;
  startedAt: string; // ISO string
  isPaused: boolean;
  pausedAt: string | null; // ISO string
  totalPausedMs: number;
}

interface SessionState {
  activeSession: ActiveSession | null;
  startSession: (topicId: string, topicTitle: string, roadmapId: string) => void;
  pauseSession: () => void;
  resumeSession: () => void;
  endSession: () => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      activeSession: null,
      startSession: (topicId, topicTitle, roadmapId) =>
        set({
          activeSession: {
            topicId,
            topicTitle,
            roadmapId,
            startedAt: new Date().toISOString(),
            isPaused: false,
            pausedAt: null,
            totalPausedMs: 0,
          },
        }),
      pauseSession: () =>
        set((state) => {
          if (!state.activeSession || state.activeSession.isPaused) return {};
          return {
            activeSession: {
              ...state.activeSession,
              isPaused: true,
              pausedAt: new Date().toISOString(),
            },
          };
        }),
      resumeSession: () =>
        set((state) => {
          if (!state.activeSession || !state.activeSession.isPaused || !state.activeSession.pausedAt) return {};
          const pauseDuration = new Date().getTime() - new Date(state.activeSession.pausedAt).getTime();
          return {
            activeSession: {
              ...state.activeSession,
              isPaused: false,
              pausedAt: null,
              totalPausedMs: state.activeSession.totalPausedMs + pauseDuration,
            },
          };
        }),
      endSession: () => set({ activeSession: null }),
    }),
    {
      name: "los-session",
    }
  )
);
