"use client";

import { useQuery } from "@tanstack/react-query";
import { Timer, Calendar, BookOpen, ExternalLink } from "lucide-react";
import Link from "next/link";
import { formatDuration } from "@/lib/utils";

interface SessionLog {
  id: string;
  startedAt: string;
  durationMinutes: number;
  topicId: string;
  topicTitle: string;
  roadmapId: string;
  roadmapTitle: string;
}

export default function StudySessionsPage() {
  const { data: sessions, isLoading } = useQuery<SessionLog[]>({
    queryKey: ["all-sessions"],
    queryFn: async () => {
      const res = await fetch("/api/sessions");
      if (!res.ok) throw new Error("Failed to load study sessions");
      return res.json();
    },
  });

  const totalSessionsCount = sessions?.length || 0;
  const totalMinutes = sessions?.reduce((sum, s) => sum + s.durationMinutes, 0) || 0;
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-zinc-900 rounded animate-pulse" />
        <div className="flex gap-4">
          <div className="h-20 w-32 bg-zinc-900/50 rounded-xl animate-pulse border border-border/50" />
          <div className="h-20 w-32 bg-zinc-900/50 rounded-xl animate-pulse border border-border/50" />
        </div>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
          Study Session Logs
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          A historical record of all focused study intervals across your curriculum.
        </p>
      </div>

      {sessions && sessions.length > 0 ? (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="flex gap-4">
            <div className="rounded-xl border border-border bg-card/30 p-4 min-w-[120px]">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                Sessions
              </span>
              <p className="text-lg font-bold text-foreground">{totalSessionsCount} logged</p>
            </div>
            <div className="rounded-xl border border-border bg-card/30 p-4 min-w-[120px]">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                Study Time
              </span>
              <p className="text-lg font-bold text-foreground">{totalHours} hrs</p>
            </div>
          </div>

          {/* Sessions Timeline List */}
          <div className="rounded-xl border border-border bg-card/20 overflow-hidden divide-y divide-border/60">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 hover:bg-zinc-950/25 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Link
                      href={`/topics/${s.topicId}`}
                      className="text-xs font-semibold text-foreground hover:underline truncate hover:text-primary transition-colors max-w-[240px] sm:max-w-md"
                    >
                      {s.topicTitle}
                    </Link>
                    <span className="text-zinc-700 text-[10px]">in</span>
                    <Link
                      href={`/roadmaps/${s.roadmapId}`}
                      className="text-[10px] text-zinc-400 hover:underline truncate max-w-[150px]"
                    >
                      {s.roadmapTitle}
                    </Link>
                  </div>

                  <div className="flex items-center gap-2 text-[9px] font-mono text-zinc-500">
                    <Calendar size={10} />
                    <span>{new Date(s.startedAt).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex h-7 items-center gap-1.5 rounded-lg border border-border bg-zinc-950 px-2.5 text-[10px] font-mono text-zinc-400">
                    <Timer size={10} />
                    <span>{formatDuration(s.durationMinutes)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border py-20 text-center max-w-xl mx-auto space-y-4">
          <Timer size={36} className="mx-auto text-muted-foreground" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">No sessions logged yet</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Study sessions will appear here as soon as you start and complete study timers on topic pages.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
