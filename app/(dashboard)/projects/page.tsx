"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderCode, Check, Tag, Compass } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface ProjectItem {
  id: string;
  title: string;
  description: string | null;
  techStack: string[] | null;
  status: string;
  milestoneTitle: string;
  roadmapTitle: string;
  roadmapId: string;
}

export default function GlobalProjectsPage() {
  const queryClient = useQueryClient();

  const { data: projects, isLoading } = useQuery<ProjectItem[]>({
    queryKey: ["all-projects"],
    queryFn: async () => {
      const res = await fetch("/api/projects");
      if (!res.ok) throw new Error("Failed to load projects");
      return res.json();
    },
  });

  const handleToggleStatus = async (projectId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "not_started" : "completed";
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) throw new Error();
      toast.success(nextStatus === "completed" ? "Project completed!" : "Project in progress.");
      
      // Invalidate queries to refresh lists
      queryClient.invalidateQueries({ queryKey: ["all-projects"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["roadmaps"] });
    } catch {
      toast.error("Failed to update status.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-zinc-900 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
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
          Hands-on Projects
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          A aggregated repository of practical exercises and programming projects in your roadmaps.
        </p>
      </div>

      {projects && projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((proj) => {
            const isCompleted = proj.status === "completed";
            return (
              <div
                key={proj.id}
                className="rounded-xl border border-border bg-card/25 p-5 space-y-4 hover:border-zinc-800 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className={cn("text-xs font-bold text-foreground", isCompleted && "text-zinc-500 line-through")}>
                      {proj.title}
                    </h3>
                    <button
                      onClick={() => handleToggleStatus(proj.id, proj.status)}
                      className={cn(
                        "h-4 w-4 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                        isCompleted
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-zinc-700 bg-zinc-900"
                      )}
                    >
                      {isCompleted && <Check size={10} />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {proj.description || "No project description provided."}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-border/30">
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                    <Link href={`/roadmaps/${proj.roadmapId}`} className="hover:underline text-foreground">
                      {proj.roadmapTitle}
                    </Link>
                    <span>{proj.milestoneTitle}</span>
                  </div>

                  {proj.techStack && proj.techStack.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {proj.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded bg-zinc-950 border border-border/40 px-1.5 py-0.5 text-[9px] text-zinc-400 font-mono"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border py-20 text-center max-w-xl mx-auto space-y-4">
          <FolderCode size={36} className="mx-auto text-muted-foreground" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">No projects found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Assignments will show up here once you import a roadmap that has project blocks, or add them manually in the editor.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
