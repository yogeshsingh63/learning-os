"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Search, Filter, ExternalLink } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface TopicItem {
  id: string;
  title: string;
  status: string;
  estimatedMinutes: number;
  actualMinutes: number;
  milestoneTitle: string;
  roadmapTitle: string;
  roadmapId: string;
}

export default function GlobalTopicsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: topics, isLoading } = useQuery<TopicItem[]>({
    queryKey: ["all-topics"],
    queryFn: async () => {
      const res = await fetch("/api/topics");
      if (!res.ok) throw new Error("Failed to load topics");
      return res.json();
    },
  });

  // Filter topics
  const filteredTopics = topics?.filter((topic) => {
    const matchesSearch =
      topic.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      topic.roadmapTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      topic.milestoneTitle.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || topic.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-zinc-900 rounded animate-pulse" />
        <div className="flex gap-4">
          <div className="h-10 w-full max-w-sm bg-zinc-900/50 rounded-lg animate-pulse border border-border/50" />
          <div className="h-10 w-32 bg-zinc-900/50 rounded-lg animate-pulse border border-border/50" />
        </div>
        <div className="h-64 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
          Topics Explorer
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Search and track the status of all learning units across all roadmaps.
        </p>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search topic or roadmap..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-border bg-card/45 focus:outline-none focus:ring-1 focus:ring-ring text-xs text-foreground placeholder:text-zinc-600"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <Filter size={12} className="text-muted-foreground shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-lg border border-border bg-card/45 focus:outline-none focus:ring-1 focus:ring-ring text-xs text-muted-foreground"
          >
            <option value="all">All Statuses</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Topics list */}
      {filteredTopics && filteredTopics.length > 0 ? (
        <div className="rounded-xl border border-border bg-card/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-zinc-950/40 text-muted-foreground font-bold tracking-wider uppercase">
                  <th className="p-3.5">Topic</th>
                  <th className="p-3.5">Roadmap</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 font-mono">Est. Time</th>
                  <th className="p-3.5 font-mono">Studied</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredTopics.map((topic) => (
                  <tr key={topic.id} className="hover:bg-zinc-950/15">
                    <td className="p-3.5">
                      <Link href={`/topics/${topic.id}`} className="font-semibold text-foreground hover:underline hover:text-primary transition-all">
                        {topic.title}
                      </Link>
                      <span className="block text-[9px] text-zinc-500 mt-0.5">{topic.milestoneTitle}</span>
                    </td>
                    <td className="p-3.5">
                      <Link href={`/roadmaps/${topic.roadmapId}`} className="text-zinc-400 hover:underline">
                        {topic.roadmapTitle}
                      </Link>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-bold border capitalize",
                          topic.status === "completed"
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                            : topic.status === "in_progress"
                            ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                            : "bg-zinc-500/10 border-zinc-500/20 text-zinc-400"
                        )}
                      >
                        {topic.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-zinc-400">{topic.estimatedMinutes}m</td>
                    <td className="p-3.5 font-mono text-zinc-400">{topic.actualMinutes}m</td>
                    <td className="p-3.5 text-right">
                      <Link
                        href={`/topics/${topic.id}`}
                        className="text-[9px] font-mono text-zinc-500 hover:text-foreground inline-flex items-center gap-1"
                      >
                        Details <ExternalLink size={9} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border py-20 text-center max-w-xl mx-auto space-y-4">
          <BookOpen size={36} className="mx-auto text-muted-foreground" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">No topics match filters</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Try adjusting your search query or status filter selection.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
