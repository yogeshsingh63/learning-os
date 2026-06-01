"use client";

import { useState } from "react";
import { useSessionStore } from "@/stores/session-store";
import { useSessionTimer } from "@/hooks/use-session-timer";
import { formatTime } from "@/lib/utils";
import { Play, Pause, Square, Timer, Check, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export function SessionTimer() {
  const { activeSession, pauseSession, resumeSession, endSession } = useSessionStore();
  const seconds = useSessionTimer();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const queryClient = useQueryClient();

  if (!activeSession) {
    return null;
  }

  const handleStopClick = () => {
    pauseSession(); // Pause automatically when confirming
    setShowConfirm(true);
  };

  const handleCancelConfirm = () => {
    setShowConfirm(false);
    resumeSession(); // Resume session
  };

  const handleFinish = async (markComplete: boolean) => {
    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      const durationMinutes = Math.max(1, Math.round(seconds / 60)); // minimum 1 minute logged

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topicId: activeSession.topicId,
          startedAt: activeSession.startedAt,
          endedAt: now,
          durationMinutes,
          markComplete,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to save study session.");
      }

      toast.success(
        markComplete
          ? `Session saved! Marked topic completed (+${durationMinutes}m)`
          : `Session saved! Progress logged (+${durationMinutes}m)`
      );

      // Invalidate queries to refresh dashboard/topic stats
      queryClient.invalidateQueries({ queryKey: ["topics"] });
      queryClient.invalidateQueries({ queryKey: ["roadmaps"] });
      queryClient.invalidateQueries({ queryKey: ["overview-stats"] });
      queryClient.invalidateQueries({ queryKey: ["weekly-stats"] });

      endSession();
      setShowConfirm(false);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to log study session.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3 relative overflow-hidden">
      {/* Background glow decorator */}
      <div className="absolute -right-10 -bottom-10 w-24 h-24 rounded-full bg-primary/5 blur-xl pointer-events-none" />

      {showConfirm ? (
        <div className="space-y-3 z-10 relative">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-foreground">Stop Session?</h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                You studied for <span className="font-semibold text-foreground">{Math.max(1, Math.round(seconds / 60))}m</span>. 
                Did you complete the topic <strong className="text-foreground">"{activeSession.topicTitle}"</strong>?
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 justify-end pt-1">
            <button
              onClick={handleCancelConfirm}
              disabled={isSaving}
              className="px-2.5 py-1 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-zinc-900 border border-border rounded cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => handleFinish(false)}
              disabled={isSaving}
              className="px-2.5 py-1 text-[10px] font-medium bg-zinc-900 hover:bg-zinc-800 border border-border text-foreground rounded cursor-pointer"
            >
              No, log time
            </button>
            <button
              onClick={() => handleFinish(true)}
              disabled={isSaving}
              className="px-2.5 py-1 text-[10px] font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded flex items-center gap-1 cursor-pointer"
            >
              <Check size={10} />
              Yes, completed
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 z-10 relative">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-primary uppercase">
              <Timer size={11} className="animate-pulse" />
              <span>Active Study Session</span>
            </div>
            <p className="text-xs font-medium text-foreground truncate max-w-[140px] sm:max-w-[200px]" title={activeSession.topicTitle}>
              {activeSession.topicTitle}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-sm font-mono font-bold tabular-nums text-foreground tracking-tight">
              {formatTime(seconds)}
            </div>

            <div className="flex items-center gap-1.5">
              {activeSession.isPaused ? (
                <button
                  onClick={resumeSession}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-border hover:bg-zinc-800 text-foreground transition-all cursor-pointer"
                  title="Resume Session"
                >
                  <Play size={11} fill="currentColor" />
                </button>
              ) : (
                <button
                  onClick={pauseSession}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-border hover:bg-zinc-800 text-foreground transition-all cursor-pointer"
                  title="Pause Session"
                >
                  <Pause size={11} fill="currentColor" />
                </button>
              )}
              <button
                onClick={handleStopClick}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 transition-all cursor-pointer"
                title="Stop Session"
              >
                <Square size={10} fill="currentColor" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
