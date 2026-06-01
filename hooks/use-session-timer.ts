import { useState, useEffect } from "react";
import { useSessionStore } from "@/stores/session-store";

export function useSessionTimer() {
  const { activeSession } = useSessionStore();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!activeSession) {
      setSeconds(0);
      return;
    }

    const calculateElapsed = () => {
      const start = new Date(activeSession.startedAt).getTime();
      let now = new Date().getTime();

      if (activeSession.isPaused && activeSession.pausedAt) {
        now = new Date(activeSession.pausedAt).getTime();
      }

      const elapsedMs = now - start - activeSession.totalPausedMs;
      setSeconds(Math.max(0, Math.floor(elapsedMs / 1000)));
    };

    calculateElapsed();

    // If session is paused, do not run interval
    if (activeSession.isPaused) {
      return;
    }

    const interval = setInterval(calculateElapsed, 1000);
    return () => clearInterval(interval);
  }, [activeSession, activeSession?.isPaused, activeSession?.pausedAt, activeSession?.totalPausedMs]);

  return seconds;
}
