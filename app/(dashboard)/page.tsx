"use client";

import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/stores/session-store";
import { useSessionTimer } from "@/hooks/use-session-timer";
import { SessionTimer } from "@/components/topics/session-timer";
import Link from "next/link";
import { 
  Flame, BookOpen, Clock, Library, Sparkles, 
  ArrowRight, Compass, Calendar, FileText, Play 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardData {
  stats: {
    totalRoadmaps: number;
    completedTopics: number;
    totalTopics: number;
    hoursThisWeek: number;
    currentStreak: number;
  };
  weeklyStats: { dateStr: string; label: string; minutes: number }[];
  continueLearning: {
    id: string;
    title: string;
    status: string;
    estimatedMinutes: number;
    milestoneTitle: string;
    milestoneWeek: string;
    phaseTitle: string;
    roadmapTitle: string;
    roadmapId: string;
    roadmapEmoji: string;
  } | null;
  upcomingTopics: {
    id: string;
    title: string;
    status: string;
    milestoneTitle: string;
    roadmapTitle: string;
    roadmapId: string;
  }[];
  recentNotes: {
    id: string;
    content: string;
    createdAt: string;
    topicId: string;
    topicTitle: string;
    roadmapId: string;
    roadmapTitle: string;
  }[];
}

export default function DashboardPage() {
  const { activeSession, startSession } = useSessionStore();

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard/stats");
      if (!res.ok) throw new Error("Failed to load dashboard data");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Loading Skeleton */}
        <div className="h-8 w-48 rounded bg-zinc-900 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-44 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
            <div className="h-60 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          </div>
          <div className="space-y-6">
            <div className="h-60 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
            <div className="h-60 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          </div>
        </div>
      </div>
    );
  }

  const stats = data?.stats || { totalRoadmaps: 0, completedTopics: 0, totalTopics: 0, hoursThisWeek: 0, currentStreak: 0 };
  const weeklyStats = data?.weeklyStats || [];
  const continueLearning = data?.continueLearning;
  const upcomingTopics = data?.upcomingTopics || [];
  const recentNotes = data?.recentNotes || [];

  // Max minutes studied in last 7 days for chart scaling
  const maxWeeklyMinutes = Math.max(...weeklyStats.map((d) => d.minutes), 60);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent flex items-center gap-2">
          <Sparkles className="text-primary shrink-0" size={18} />
          Welcome back
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Here is your learning overview. You have studied {stats.hoursThisWeek} hours this week.
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Streak */}
        <div className="rounded-xl border border-border bg-card/30 p-4 flex items-center justify-between group hover:border-zinc-800 transition-all">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Streak</span>
            <p className="text-base md:text-lg font-bold text-foreground">{stats.currentStreak} days</p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-orange-500/10 border border-orange-500/25 flex items-center justify-center text-orange-400">
            <Flame size={16} fill="currentColor" className={cn(stats.currentStreak > 0 && "animate-bounce")} />
          </div>
        </div>

        {/* Hours Studied */}
        <div className="rounded-xl border border-border bg-card/30 p-4 flex items-center justify-between group hover:border-zinc-800 transition-all">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">This Week</span>
            <p className="text-base md:text-lg font-bold text-foreground">{stats.hoursThisWeek} hrs</p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-400">
            <Clock size={16} />
          </div>
        </div>

        {/* Completed Topics */}
        <div className="rounded-xl border border-border bg-card/30 p-4 flex items-center justify-between group hover:border-zinc-800 transition-all">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Progress</span>
            <p className="text-base md:text-lg font-bold text-foreground">
              {stats.completedTopics} <span className="text-[10px] text-muted-foreground font-normal">/ {stats.totalTopics}</span>
            </p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
            <BookOpen size={16} />
          </div>
        </div>

        {/* Total Roadmaps */}
        <div className="rounded-xl border border-border bg-card/30 p-4 flex items-center justify-between group hover:border-zinc-800 transition-all">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Roadmaps</span>
            <p className="text-base md:text-lg font-bold text-foreground">{stats.totalRoadmaps} active</p>
          </div>
          <div className="h-9 w-9 rounded-lg bg-purple-500/10 border border-purple-500/25 flex items-center justify-center text-purple-400">
            <Library size={16} />
          </div>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Columns (Col Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active study timer if one is ticking */}
          <SessionTimer />

          {/* Continue Learning Card */}
          {continueLearning ? (
            <div className="rounded-xl border border-border bg-card/30 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Continue Learning</span>
                <Link
                  href={`/roadmaps/${continueLearning.roadmapId}`}
                  className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                >
                  View full roadmap <ArrowRight size={12} />
                </Link>
              </div>

              <div className="flex items-start gap-4">
                <div className="text-3xl p-3 bg-zinc-900 border border-border rounded-xl">
                  {continueLearning.roadmapEmoji || "🧭"}
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wide">
                    {continueLearning.roadmapTitle} • {continueLearning.milestoneWeek || continueLearning.milestoneTitle}
                  </span>
                  <h3 className="text-base font-bold text-foreground truncate">{continueLearning.title}</h3>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {continueLearning.phaseTitle} — {continueLearning.estimatedMinutes ? `${continueLearning.estimatedMinutes} mins estimated` : "No estimation"}
                  </p>
                </div>
              </div>

              {/* Start Session Trigger */}
              {!activeSession && (
                <button
                  onClick={() => startSession(continueLearning.id, continueLearning.title, continueLearning.roadmapId)}
                  className="w-full flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/95 transition-all shadow-md cursor-pointer"
                >
                  <Play size={12} fill="currentColor" />
                  Start Study Session
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-3">
              <Compass size={32} className="mx-auto text-muted-foreground" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">No active topics</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                  Import a roadmap file or create a blank one to select topics and start tracking your study sessions.
                </p>
              </div>
              <Link
                href="/roadmaps/upload"
                className="inline-flex h-8 items-center justify-center rounded-lg bg-zinc-900 border border-border px-4 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-zinc-800 transition-all cursor-pointer"
              >
                Import your first roadmap
              </Link>
            </div>
          )}

          {/* Weekly Progress Chart */}
          <div className="rounded-xl border border-border bg-card/30 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Calendar size={12} /> Study Minutes (Last 7 days)
              </span>
            </div>

            {/* Custom CSS Bar Chart */}
            <div className="flex items-end justify-between gap-2 h-36 pt-4 border-b border-border/40 relative">
              {weeklyStats.map((day) => {
                const pct = (day.minutes / maxWeeklyMinutes) * 100;
                const hours = Math.round((day.minutes / 60) * 10) / 10;
                return (
                  <div key={day.dateStr} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end relative">
                    {/* Tooltip on hover */}
                    <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-950 border border-border text-[9px] font-mono px-1.5 py-0.5 rounded text-foreground -top-1 z-10 pointer-events-none whitespace-nowrap shadow-xl">
                      {hours}h ({day.minutes}m)
                    </div>
                    {/* Bar */}
                    <div
                      style={{ height: `${Math.max(4, pct)}%` }}
                      className={cn(
                        "w-full rounded-t-sm transition-all duration-300",
                        day.minutes > 0 
                          ? "bg-gradient-to-t from-primary/80 to-primary group-hover:brightness-110" 
                          : "bg-zinc-900/50 border border-border/10"
                      )}
                    />
                    {/* Label */}
                    <span className="text-[9px] font-mono text-zinc-500 uppercase mt-1 shrink-0">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column (Col Span 1) */}
        <div className="space-y-6">
          {/* Upcoming Topics */}
          <div className="rounded-xl border border-border bg-card/30 p-4 space-y-3">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Next up</h3>
            <div className="space-y-2">
              {upcomingTopics.map((topic) => (
                <div key={topic.id} className="flex items-start gap-2.5 rounded-lg border border-border/40 bg-zinc-950/20 p-2.5 hover:border-zinc-800 transition-colors group">
                  <div className="h-5 w-5 rounded bg-zinc-900 border border-border text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    →
                  </div>
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <h4 className="text-xs font-semibold text-foreground truncate group-hover:underline transition-all">
                      <Link href={`/topics/${topic.id}`}>{topic.title}</Link>
                    </h4>
                    <p className="text-[9px] text-muted-foreground truncate">
                      {topic.roadmapTitle} • {topic.milestoneTitle}
                    </p>
                  </div>
                </div>
              ))}
              {upcomingTopics.length === 0 && (
                <div className="text-xs text-muted-foreground/60 italic py-4 text-center">
                  No upcoming topics found.
                </div>
              )}
            </div>
          </div>

          {/* Recent Notes */}
          <div className="rounded-xl border border-border bg-card/30 p-4 space-y-3">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FileText size={12} /> Recent Notes
            </h3>
            <div className="space-y-3">
              {recentNotes.map((note) => (
                <div key={note.id} className="rounded-lg border border-border/40 bg-zinc-950/25 p-3 space-y-2 hover:border-zinc-800 transition-colors">
                  <Link href={`/topics/${note.topicId}`} className="text-xs font-semibold text-foreground hover:underline block truncate">
                    {note.topicTitle}
                  </Link>
                  <p className="text-[10px] text-muted-foreground line-clamp-3 leading-relaxed font-mono whitespace-pre-wrap bg-zinc-950/80 p-1.5 rounded border border-border/20">
                    {note.content.substring(0, 150)}
                  </p>
                  <span className="text-[8px] font-mono text-zinc-500 uppercase block">
                    {new Date(note.createdAt).toLocaleDateString()} • {note.roadmapTitle}
                  </span>
                </div>
              ))}
              {recentNotes.length === 0 && (
                <div className="text-xs text-muted-foreground/60 italic py-4 text-center">
                  No study notes written yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
