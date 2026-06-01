"use client";

import { useRoadmaps } from "@/hooks/use-roadmap";
import Link from "next/link";
import { Plus, Trash2, Library, Tag, Compass } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function RoadmapsListPage() {
  const { data: roadmaps, isLoading } = useRoadmaps();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault(); // prevent navigation since the card is wrapped in a Link
    e.stopPropagation();

    if (!confirm("Are you sure you want to delete this roadmap? This will permanently delete all its phases, weeks, topics, and study history. This action cannot be undone.")) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await fetch(`/api/roadmaps/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete roadmap.");
      }

      toast.success("Roadmap deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["roadmaps"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to delete roadmap.");
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-8 w-40 bg-zinc-900 rounded animate-pulse" />
          <div className="h-9 w-32 bg-zinc-900 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-44 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
            My Learning Roadmaps
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Manage your imported curriculum files and track your study progression.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/roadmaps/new"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-zinc-950 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-zinc-900 transition-all cursor-pointer"
          >
            <Plus size={13} />
            Create Blank
          </Link>
          <Link
            href="/roadmaps/upload"
            className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/95 transition-all shadow-sm cursor-pointer"
          >
            <Plus size={13} />
            Import File
          </Link>
        </div>
      </div>

      {/* Grid of Roadmaps */}
      {roadmaps && roadmaps.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roadmaps.map((roadmap) => {
            const hasStarted = roadmap.completedTopics > 0;
            const isCompleted = roadmap.completedTopics === roadmap.totalTopics && roadmap.totalTopics > 0;
            
            let statusText = "Not Started";
            let statusColor = "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
            
            if (isCompleted) {
              statusText = "Completed";
              statusColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
            } else if (hasStarted) {
              statusText = "In Progress";
              statusColor = "bg-blue-500/10 text-blue-400 border-blue-500/20";
            }

            return (
              <Link
                key={roadmap.id}
                href={`/roadmaps/${roadmap.id}`}
                className="group relative flex flex-col rounded-xl border border-border bg-card/30 p-5 hover:border-zinc-800 hover:bg-card/40 transition-all"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="text-2xl p-2 bg-zinc-900 border border-border rounded-lg group-hover:scale-105 transition-transform">
                    {roadmap.emoji || "🧭"}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={cn("text-[9px] font-mono font-medium px-2 py-0.5 rounded-full border", statusColor)}>
                      {statusText}
                    </span>
                    <button
                      onClick={(e) => handleDelete(roadmap.id, e)}
                      disabled={deletingId === roadmap.id}
                      className="rounded p-1 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
                      title="Delete Roadmap"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Body */}
                <div className="mt-4 flex-1 space-y-1">
                  <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {roadmap.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {roadmap.description || "No description provided."}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="mt-5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                    <span>
                      {roadmap.completedTopics} / {roadmap.totalTopics} Topics
                    </span>
                    <span>{roadmap.progress}%</span>
                  </div>
                  <div className="h-1 w-full bg-zinc-900 rounded-full overflow-hidden border border-border/10">
                    <div
                      style={{ width: `${roadmap.progress}%` }}
                      className="h-full bg-primary rounded-full transition-all duration-500"
                    />
                  </div>
                </div>

                {/* Tags */}
                {roadmap.tags && roadmap.tags.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-border/30 flex flex-wrap gap-1.5">
                    {roadmap.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded bg-zinc-950 border border-border/40 px-1.5 py-0.5 text-[9px] text-zinc-500"
                      >
                        <Tag size={8} />
                        {tag}
                      </span>
                    ))}
                    {roadmap.tags.length > 3 && (
                      <span className="text-[9px] text-zinc-600 font-mono self-center">
                        +{roadmap.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border py-20 text-center max-w-xl mx-auto space-y-4">
          <Library size={36} className="mx-auto text-muted-foreground" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">No roadmaps found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Transform your static syllabus, week layouts, or developer roadmaps into dynamic learning tracks.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/roadmaps/new"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-zinc-950 px-4 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-zinc-900 transition-all cursor-pointer"
            >
              Create Blank Roadmap
            </Link>
            <Link
              href="/roadmaps/upload"
              className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/95 transition-all shadow-sm cursor-pointer"
            >
              Import Roadmap File
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
