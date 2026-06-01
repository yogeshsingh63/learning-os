"use client";

import { useState, use } from "react";
import { useRoadmap } from "@/hooks/use-roadmap";
import { useSessionStore } from "@/stores/session-store";
import { 
  Plus, Trash2, Edit2, Play, Check, ChevronRight, 
  ChevronDown, Library, Settings as SettingsIcon,
  BookOpen, FolderCode, Link2, ExternalLink, Tag, Save,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function RoadmapDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: roadmap, isLoading, error } = useRoadmap(id);
  const { activeSession, startSession } = useSessionStore();

  // Active Tab: overview, topics, projects, resources, settings
  const [activeTab, setActiveTab] = useState("overview");

  // Inline editing states (maps id to true when editing)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // Loading states for item creation/mutation
  const [mutatingId, setMutatingId] = useState<string | null>(null);

  // Settings tab form states
  const [settingsTitle, setSettingsTitle] = useState("");
  const [settingsDesc, setSettingsDesc] = useState("");
  const [settingsEmoji, setSettingsEmoji] = useState("");
  const [settingsTags, setSettingsTags] = useState("");

  const refreshTree = () => {
    queryClient.invalidateQueries({ queryKey: ["roadmaps", id] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    queryClient.invalidateQueries({ queryKey: ["roadmaps"] });
  };

  // Initialize settings values once roadmap loads
  useState(() => {
    if (roadmap) {
      setSettingsTitle(roadmap.title);
      setSettingsDesc(roadmap.description || "");
      setSettingsEmoji(roadmap.emoji || "🧭");
      setSettingsTags(roadmap.tags?.join(", ") || "");
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-zinc-900 rounded animate-pulse" />
        <div className="flex gap-2 border-b border-border pb-px">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-9 w-20 bg-zinc-900 rounded animate-pulse" />
          ))}
        </div>
        <div className="space-y-4">
          <div className="h-44 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          <div className="h-44 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
        </div>
      </div>
    );
  }

  if (error || !roadmap) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center space-y-3 max-w-md mx-auto">
        <AlertCircle size={32} className="mx-auto text-red-400" />
        <h3 className="text-sm font-semibold text-foreground">Failed to load roadmap</h3>
        <p className="text-xs text-muted-foreground">The roadmap may have been deleted or does not exist.</p>
        <Link href="/roadmaps" className="inline-flex h-8 items-center bg-zinc-900 border border-border px-4 rounded text-xs text-foreground font-semibold">
          Return to list
        </Link>
      </div>
    );
  }

  // ----------------------------------------------------
  // Inline rename logic
  // ----------------------------------------------------
  const startEditing = (itemId: string, currentVal: string) => {
    setEditingId(itemId);
    setEditValue(currentVal);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleRename = async (itemId: string, type: "phase" | "milestone" | "topic" | "resource" | "project") => {
    if (!editValue.trim()) return;

    let endpoint = "";
    if (type === "phase") endpoint = `/api/phases/${itemId}`;
    else if (type === "milestone") endpoint = `/api/milestones/${itemId}`;
    else if (type === "topic") endpoint = `/api/topics/${itemId}`;
    else if (type === "resource") endpoint = `/api/resources/${itemId}`;
    else if (type === "project") endpoint = `/api/projects/${itemId}`;

    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editValue.trim() }),
      });

      if (!res.ok) throw new Error("Failed to rename item");
      
      toast.success("Renamed successfully");
      refreshTree();
    } catch (e) {
      toast.error("Failed to save changes.");
    } finally {
      setEditingId(null);
      setEditValue("");
    }
  };

  // ----------------------------------------------------
  // Delete logic
  // ----------------------------------------------------
  const handleDeleteItem = async (itemId: string, type: "phase" | "milestone" | "topic" | "resource" | "project") => {
    if (!confirm(`Are you sure you want to delete this ${type}? This action cannot be undone.`)) {
      return;
    }

    let endpoint = "";
    if (type === "phase") endpoint = `/api/phases/${itemId}`;
    else if (type === "milestone") endpoint = `/api/milestones/${itemId}`;
    else if (type === "topic") endpoint = `/api/topics/${itemId}`;
    else if (type === "resource") endpoint = `/api/resources/${itemId}`;
    else if (type === "project") endpoint = `/api/projects/${itemId}`;

    setMutatingId(itemId);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) throw new Error(`Failed to delete ${type}`);
      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted.`);
      refreshTree();
    } catch (e) {
      toast.error(`Failed to delete ${type}.`);
    } finally {
      setMutatingId(null);
    }
  };

  // ----------------------------------------------------
  // Add item logic
  // ----------------------------------------------------
  const handleAddPhase = async () => {
    const nextOrder = roadmap.phases.length + 1;
    setMutatingId("add-phase");
    try {
      const res = await fetch("/api/phases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadmapId: id,
          title: `Phase ${nextOrder}`,
          order: nextOrder,
        }),
      });

      if (!res.ok) throw new Error();
      toast.success("Phase added!");
      refreshTree();
    } catch (e) {
      toast.error("Failed to add phase.");
    } finally {
      setMutatingId(null);
    }
  };

  const handleAddMilestone = async (phaseId: string, currentLength: number) => {
    const nextOrder = currentLength + 1;
    setMutatingId(`add-ms-${phaseId}`);
    try {
      const res = await fetch("/api/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phaseId,
          title: "New Week / Unit",
          weekNumber: `Week ${String(nextOrder).padStart(2, "0")}`,
          order: nextOrder,
        }),
      });

      if (!res.ok) throw new Error();
      toast.success("Week added!");
      refreshTree();
    } catch (e) {
      toast.error("Failed to add week.");
    } finally {
      setMutatingId(null);
    }
  };

  const handleAddTopic = async (milestoneId: string) => {
    setMutatingId(`add-topic-${milestoneId}`);
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId,
          title: "New Topic",
        }),
      });

      if (!res.ok) throw new Error();
      toast.success("Topic added!");
      refreshTree();
    } catch (e) {
      toast.error("Failed to add topic.");
    } finally {
      setMutatingId(null);
    }
  };

  const handleAddResource = async (milestoneId: string, topicId?: string) => {
    setMutatingId(`add-res-${milestoneId}`);
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId: topicId ? undefined : milestoneId,
          topicId: topicId || undefined,
          title: "New Resource Link",
          url: "https://",
          type: "link",
        }),
      });

      if (!res.ok) throw new Error();
      toast.success("Resource added!");
      refreshTree();
    } catch (e) {
      toast.error("Failed to add resource.");
    } finally {
      setMutatingId(null);
    }
  };

  const handleAddProject = async (milestoneId: string) => {
    setMutatingId(`add-proj-${milestoneId}`);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId,
          title: "New Practical Project",
        }),
      });

      if (!res.ok) throw new Error();
      toast.success("Project added!");
      refreshTree();
    } catch (e) {
      toast.error("Failed to add project.");
    } finally {
      setMutatingId(null);
    }
  };

  // ----------------------------------------------------
  // Interactive Checkbox / Toggle logic
  // ----------------------------------------------------
  const handleToggleTopicStatus = async (topicId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "not_started" : "completed";
    try {
      const res = await fetch(`/api/topics/${topicId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) throw new Error();
      toast.success(nextStatus === "completed" ? "Topic completed!" : "Topic reset.");
      refreshTree();
    } catch (e) {
      toast.error("Failed to update status.");
    }
  };

  const handleToggleProjectStatus = async (projectId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "not_started" : "completed";
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) throw new Error();
      toast.success(nextStatus === "completed" ? "Project completed!" : "Project in progress.");
      refreshTree();
    } catch (e) {
      toast.error("Failed to update status.");
    }
  };

  const handleToggleResourceStatus = async (resId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "not_started" : "completed";
    try {
      const res = await fetch(`/api/resources/${resId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) throw new Error();
      refreshTree();
    } catch (e) {
      toast.error("Failed to update status.");
    }
  };

  // ----------------------------------------------------
  // Settings Submit logic
  // ----------------------------------------------------
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setMutatingId("save-settings");

    try {
      const tags = settingsTags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      const res = await fetch(`/api/roadmaps/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: settingsTitle.trim(),
          description: settingsDesc.trim() || null,
          emoji: settingsEmoji.trim() || "🧭",
          tags,
        }),
      });

      if (!res.ok) throw new Error();
      toast.success("Settings updated!");
      refreshTree();
    } catch (e) {
      toast.error("Failed to save settings.");
    } finally {
      setMutatingId(null);
    }
  };

  const handleDeleteRoadmap = async () => {
    if (!confirm("Are you sure you want to delete this entire roadmap? This cannot be undone.")) {
      return;
    }

    setMutatingId("delete-roadmap");
    try {
      const res = await fetch(`/api/roadmaps/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Roadmap deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["roadmaps"] });
      router.push("/roadmaps");
    } catch (e) {
      toast.error("Failed to delete roadmap.");
      setMutatingId(null);
    }
  };

  // Helper stats for calculation
  const totalTopics = roadmap.phases.reduce(
    (acc, p) => acc + p.milestones.reduce((acc2, m) => acc2 + m.topics.length, 0),
    0
  );
  const completedTopics = roadmap.phases.reduce(
    (acc, p) =>
      acc +
      p.milestones.reduce(
        (acc2, m) => acc2 + m.topics.filter((t) => t.status === "completed").length,
        0
      ),
    0
  );
  const progressPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Roadmap Header Meta */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <div className="text-3xl p-2.5 bg-zinc-900 border border-border rounded-xl">
            {roadmap.emoji || "🧭"}
          </div>
          <div className="space-y-1 min-w-0">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground truncate">
              {roadmap.title}
            </h1>
            <p className="text-xs text-muted-foreground max-w-xl line-clamp-2">
              {roadmap.description || "No description provided."}
            </p>
          </div>
        </div>

        {/* Progress Display */}
        <div className="flex flex-col items-end gap-1.5 self-start md:self-auto min-w-[120px]">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
            <span>
              {completedTopics} / {totalTopics} Topics Complete
            </span>
            <span className="font-semibold text-foreground">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-32 bg-zinc-900 rounded-full overflow-hidden border border-border/10">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-primary rounded-full transition-all duration-300"
            />
          </div>
        </div>
      </div>

      {/* Tabs list */}
      <div className="flex gap-2 border-b border-border pb-px overflow-x-auto scrollbar-none">
        {[
          { id: "overview", label: "Overview", icon: Library },
          { id: "topics", label: "Topics Table", icon: BookOpen },
          { id: "projects", label: "Projects", icon: FolderCode },
          { id: "resources", label: "Resources Center", icon: Link2 },
          { id: "settings", label: "Settings", icon: SettingsIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border-b-2 -mb-px transition-all cursor-pointer",
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Overview tab */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {roadmap.phases.map((phase, pIdx) => (
            <div key={phase.id} className="rounded-xl border border-border bg-card/15 overflow-hidden">
              {/* Phase Header */}
              <div className="flex items-center justify-between p-3.5 bg-zinc-950/40 border-b border-border">
                <div className="flex items-center gap-2 flex-1">
                  {editingId === phase.id ? (
                    <div className="flex items-center gap-1.5 flex-1 max-w-md">
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="h-7 px-2 border border-border bg-background rounded text-xs focus:outline-none w-full"
                        autoFocus
                      />
                      <button
                        onClick={() => handleRename(phase.id, "phase")}
                        className="h-7 px-2.5 rounded bg-primary text-primary-foreground text-[10px] font-bold"
                      >
                        Save
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="h-7 px-2 rounded border border-border text-[10px] font-medium hover:bg-zinc-900"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 group flex-1">
                      <span className="text-xs font-bold font-mono px-2 py-0.5 rounded border bg-zinc-900 border-border/60 text-muted-foreground uppercase">
                        Phase {phase.order}
                      </span>
                      <h3
                        onClick={() => startEditing(phase.id, phase.title)}
                        className="text-xs font-bold text-foreground cursor-pointer hover:underline flex items-center gap-1"
                      >
                        {phase.title}
                        <Edit2 size={10} className="text-zinc-600 opacity-0 group-hover:opacity-100" />
                      </h3>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleAddMilestone(phase.id, phase.milestones.length)}
                    disabled={mutatingId === `add-ms-${phase.id}`}
                    className="flex h-7 items-center gap-1 rounded bg-zinc-900 border border-border hover:bg-zinc-800 px-2 text-[10px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <Plus size={10} /> Add Week
                  </button>
                  <button
                    onClick={() => handleDeleteItem(phase.id, "phase")}
                    disabled={mutatingId === phase.id}
                    className="rounded p-1 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {/* Phase body */}
              <div className="p-4 space-y-4">
                {phase.milestones.map((ms, msIdx) => (
                  <div key={ms.id} className="rounded-lg border border-border/80 bg-zinc-950/20 p-3.5 space-y-3 relative group/ms">
                    {/* Milestone header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 flex-1">
                        {editingId === ms.id ? (
                          <div className="flex items-center gap-1.5 flex-1 max-w-md">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="h-7 px-2 border border-border bg-background rounded text-xs focus:outline-none w-full"
                              autoFocus
                            />
                            <button
                              onClick={() => handleRename(ms.id, "milestone")}
                              className="h-7 px-2.5 rounded bg-primary text-primary-foreground text-[10px] font-bold"
                            >
                              Save
                            </button>
                            <button
                              onClick={cancelEditing}
                              className="h-7 px-2 rounded border border-border text-[10px] font-medium"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 flex-1 group/title">
                            {ms.weekNumber && (
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-900 border border-border/40 text-muted-foreground">
                                {ms.weekNumber}
                              </span>
                            )}
                            <h4
                              onClick={() => startEditing(ms.id, ms.title)}
                              className="text-xs font-semibold text-foreground cursor-pointer hover:underline flex items-center gap-1"
                            >
                              {ms.title}
                              <Edit2 size={10} className="text-zinc-600 opacity-0 group-hover/title:opacity-100" />
                            </h4>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleDeleteItem(ms.id, "milestone")}
                        disabled={mutatingId === ms.id}
                        className="rounded p-1 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 opacity-0 group-hover/ms:opacity-100 transition-all cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>

                    {/* Milestone description */}
                    {ms.description && (
                      <div className="bg-background/45 border border-border rounded px-3 py-1.5 text-[10px] font-mono text-zinc-400">
                        {ms.description}
                      </div>
                    )}

                    {/* Topics, resources, projects grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Topics */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-muted-foreground uppercase border-b border-border/40 pb-1">
                          <span className="flex items-center gap-1"><BookOpen size={10} /> Topics</span>
                          <button
                            onClick={() => handleAddTopic(ms.id)}
                            className="hover:text-foreground cursor-pointer"
                          >
                            + Add Topic
                          </button>
                        </div>
                        <div className="space-y-1">
                          {ms.topics.map((topic) => {
                            const isTicking = activeSession?.topicId === topic.id;
                            const isCompleted = topic.status === "completed";
                            const isInProgress = topic.status === "in_progress";

                            return (
                              <div
                                key={topic.id}
                                className={cn(
                                  "flex items-center justify-between gap-2 p-1.5 rounded-lg border border-transparent hover:border-border/60 hover:bg-zinc-950/40 transition-colors group/topic",
                                  isTicking && "border-primary/20 bg-primary/5 hover:bg-primary/5"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  {/* Checkbox trigger status */}
                                  <button
                                    onClick={() => handleToggleTopicStatus(topic.id, topic.status)}
                                    className={cn(
                                      "h-4 w-4 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                                      isCompleted
                                        ? "bg-primary border-primary text-primary-foreground"
                                        : isInProgress
                                        ? "border-blue-400/50 bg-blue-500/10 text-blue-400"
                                        : "border-zinc-700 bg-zinc-900 hover:border-zinc-500"
                                    )}
                                  >
                                    {isCompleted && <Check size={10} />}
                                    {!isCompleted && isInProgress && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                                  </button>

                                  {editingId === topic.id ? (
                                    <input
                                      type="text"
                                      value={editValue}
                                      onChange={(e) => setEditValue(e.target.value)}
                                      onBlur={() => handleRename(topic.id, "topic")}
                                      onKeyDown={(e) => e.key === "Enter" && handleRename(topic.id, "topic")}
                                      className="h-6 px-1.5 bg-background border border-border rounded text-[11px] w-full"
                                      autoFocus
                                    />
                                  ) : (
                                    <span
                                      onClick={() => startEditing(topic.id, topic.title)}
                                      className={cn(
                                        "text-[11px] font-medium truncate cursor-pointer hover:underline",
                                        isCompleted ? "text-zinc-500 line-through" : "text-foreground",
                                        isTicking && "text-primary font-semibold"
                                      )}
                                    >
                                      {topic.title}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {/* Timer button */}
                                  {!isCompleted && !isTicking && (
                                    <button
                                      onClick={() => startSession(topic.id, topic.title, id)}
                                      className="opacity-0 group-hover/topic:opacity-100 p-1 hover:bg-zinc-800 text-muted-foreground hover:text-foreground rounded transition-all cursor-pointer"
                                      title="Start Session"
                                    >
                                      <Play size={10} fill="currentColor" />
                                    </button>
                                  )}
                                  <Link
                                    href={`/topics/${topic.id}`}
                                    className="opacity-0 group-hover/topic:opacity-100 px-1 text-[9px] text-zinc-500 hover:text-foreground rounded hover:bg-zinc-800 transition-all font-mono"
                                  >
                                    View
                                  </Link>
                                  <button
                                    onClick={() => handleDeleteItem(topic.id, "topic")}
                                    className="opacity-0 group-hover/topic:opacity-100 p-1 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 rounded transition-all cursor-pointer"
                                  >
                                    <Trash2 size={10} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Resources / Projects */}
                      <div className="space-y-4">
                        {/* Resources */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-muted-foreground uppercase border-b border-border/40 pb-1">
                            <span className="flex items-center gap-1"><Link2 size={10} /> Resources</span>
                            <button
                              onClick={() => handleAddResource(ms.id)}
                              className="hover:text-foreground cursor-pointer"
                            >
                              + Add Link
                            </button>
                          </div>
                          <div className="space-y-1">
                            {ms.resources.map((res) => {
                              const isCompleted = res.status === "completed";
                              return (
                                <div key={res.id} className="flex items-center justify-between gap-2 p-1 border border-border/40 bg-zinc-950/45 rounded group/res">
                                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                    <button
                                      onClick={() => handleToggleResourceStatus(res.id, res.status)}
                                      className={cn(
                                        "h-3.5 w-3.5 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                                        isCompleted
                                          ? "bg-primary border-primary text-primary-foreground"
                                          : "border-zinc-700 bg-zinc-900 hover:border-zinc-500"
                                      )}
                                    >
                                      {isCompleted && <Check size={8} />}
                                    </button>
                                    {editingId === res.id ? (
                                      <input
                                        type="text"
                                        value={editValue}
                                        onChange={(e) => setEditValue(e.target.value)}
                                        onBlur={() => handleRename(res.id, "resource")}
                                        onKeyDown={(e) => e.key === "Enter" && handleRename(res.id, "resource")}
                                        className="h-5 px-1 bg-background border border-border rounded text-[9px] w-full"
                                        autoFocus
                                      />
                                    ) : (
                                      <a
                                        href={res.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                          "text-[10px] font-medium truncate flex items-center gap-1 hover:underline hover:text-primary",
                                          isCompleted ? "text-zinc-500 line-through" : "text-foreground"
                                        )}
                                      >
                                        <span onClick={(e) => {
                                          if (e.currentTarget === e.target) {
                                            e.preventDefault();
                                            startEditing(res.id, res.title);
                                          }
                                        }}>{res.title}</span>
                                        <ExternalLink size={8} className="text-zinc-600 shrink-0" />
                                      </a>
                                    )}
                                  </div>

                                  <button
                                    onClick={() => handleDeleteItem(res.id, "resource")}
                                    className="opacity-0 group-hover/res:opacity-100 p-0.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 rounded transition-all cursor-pointer"
                                  >
                                    <Trash2 size={9} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Projects */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-muted-foreground uppercase border-b border-border/40 pb-1">
                            <span className="flex items-center gap-1"><FolderCode size={10} /> Projects</span>
                            <button
                              onClick={() => handleAddProject(ms.id)}
                              className="hover:text-foreground cursor-pointer"
                            >
                              + Add Proj
                            </button>
                          </div>
                          <div className="space-y-1">
                            {ms.projects.map((proj) => {
                              const isCompleted = proj.status === "completed";
                              return (
                                <div key={proj.id} className="flex items-center justify-between gap-2 p-1 border border-border/40 bg-zinc-950/45 rounded group/proj">
                                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                    <button
                                      onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
                                      className={cn(
                                        "h-3.5 w-3.5 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                                        isCompleted
                                          ? "bg-primary border-primary text-primary-foreground"
                                          : "border-zinc-700 bg-zinc-900"
                                      )}
                                    >
                                      {isCompleted && <Check size={8} />}
                                    </button>
                                    {editingId === proj.id ? (
                                      <input
                                        type="text"
                                        value={editValue}
                                        onChange={(e) => setEditValue(e.target.value)}
                                        onBlur={() => handleRename(proj.id, "project")}
                                        onKeyDown={(e) => e.key === "Enter" && handleRename(proj.id, "project")}
                                        className="h-5 px-1 bg-background border border-border rounded text-[9px] w-full"
                                        autoFocus
                                      />
                                    ) : (
                                      <span
                                        onClick={() => startEditing(proj.id, proj.title)}
                                        className={cn(
                                          "text-[10px] font-medium truncate cursor-pointer hover:underline",
                                          isCompleted ? "text-zinc-500 line-through" : "text-foreground"
                                        )}
                                      >
                                        {proj.title}
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    onClick={() => handleDeleteItem(proj.id, "project")}
                                    className="opacity-0 group-hover/proj:opacity-100 p-0.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 rounded transition-all cursor-pointer"
                                  >
                                    <Trash2 size={9} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Add Phase button */}
          <button
            onClick={handleAddPhase}
            disabled={mutatingId === "add-phase"}
            className="w-full flex h-12 items-center justify-center gap-1.5 rounded-xl border border-dashed border-border hover:border-zinc-700 bg-card/5 hover:bg-card/10 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <Plus size={14} /> Add Phase
          </button>
        </div>
      )}

      {/* Topics Table tab */}
      {activeTab === "topics" && (
        <div className="rounded-xl border border-border bg-card/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-zinc-950/40 text-muted-foreground font-bold tracking-wider uppercase">
                  <th className="p-3">Topic Title</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Est. Time</th>
                  <th className="p-3">Actual Time</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {roadmap.phases.map((phase) =>
                  phase.milestones.map((ms) =>
                    ms.topics.map((topic) => (
                      <tr key={topic.id} className="hover:bg-zinc-950/20">
                        <td className="p-3 font-medium text-foreground">
                          <Link href={`/topics/${topic.id}`} className="hover:underline">
                            {topic.title}
                          </Link>
                          <span className="block text-[10px] text-zinc-500 font-mono mt-0.5">
                            {phase.title} • {ms.weekNumber || ms.title}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium border capitalize",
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
                        <td className="p-3 font-mono text-zinc-400">{topic.estimatedMinutes}m</td>
                        <td className="p-3 font-mono text-zinc-400">{topic.actualMinutes}m</td>
                        <td className="p-3 text-right">
                          <Link
                            href={`/topics/${topic.id}`}
                            className="text-[10px] text-zinc-500 hover:text-foreground font-mono"
                          >
                            Edit detail
                          </Link>
                        </td>
                      </tr>
                    ))
                  )
                )}
                {totalTopics === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-zinc-500 italic">
                      No topics added yet. Start adding phases & topics in the Overview tab.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Projects tab */}
      {activeTab === "projects" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {roadmap.phases.map((phase) =>
            phase.milestones.map((ms) =>
              ms.projects.map((proj) => {
                const isCompleted = proj.status === "completed";
                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-border bg-card/20 p-5 space-y-4 hover:border-zinc-800 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h4
                          className={cn(
                            "text-sm font-bold text-foreground",
                            isCompleted && "text-zinc-500 line-through"
                          )}
                        >
                          {proj.title}
                        </h4>
                        <button
                          onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
                          className={cn(
                            "h-4 w-4 rounded flex items-center justify-center border transition-colors cursor-pointer",
                            isCompleted
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-zinc-700 bg-zinc-900 hover:border-zinc-500"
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
                      <span className="text-[9px] font-mono text-zinc-500 uppercase block">
                        Milestone: {phase.title} • {ms.weekNumber || ms.title}
                      </span>
                      {proj.techStack && proj.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {proj.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded bg-zinc-950 border border-border/45 px-1.5 py-0.5 text-[9px] text-zinc-400 font-mono"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )
          )}
          {roadmap.phases.every((p) => p.milestones.every((m) => m.projects.length === 0)) && (
            <div className="col-span-2 rounded-xl border border-dashed border-border py-12 text-center text-xs text-muted-foreground">
              No projects added to this roadmap.
            </div>
          )}
        </div>
      )}

      {/* Resources tab */}
      {activeTab === "resources" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card/20 overflow-hidden">
            <div className="p-4 border-b border-border bg-zinc-950/20">
              <h3 className="text-xs font-bold text-foreground">Resources Center</h3>
              <p className="text-[10px] text-zinc-500">
                All parsed links, documentations, and videos associated with this roadmap.
              </p>
            </div>

            <div className="divide-y divide-border/60">
              {roadmap.phases.map((phase) =>
                phase.milestones.map((ms) => {
                  // Gather all resources (milestone-level + topic-level)
                  const allMsResources: any[] = [...ms.resources];
                  ms.topics.forEach((t) => {
                    t.resources.forEach((r) => {
                      allMsResources.push({ ...r, topicTitle: t.title });
                    });
                  });

                  if (allMsResources.length === 0) return null;

                  return (
                    <div key={ms.id} className="p-4 space-y-3">
                      <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">
                        {phase.title} • {ms.weekNumber || ms.title}
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {allMsResources.map((res) => {
                          const isCompleted = res.status === "completed";
                          return (
                            <div
                              key={res.id}
                              className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border/40 bg-zinc-950/20 hover:border-zinc-800 transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <button
                                  onClick={() => handleToggleResourceStatus(res.id, res.status)}
                                  className={cn(
                                    "h-4 w-4 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                                    isCompleted
                                      ? "bg-primary border-primary text-primary-foreground"
                                      : "border-zinc-700 bg-zinc-900"
                                  )}
                                >
                                  {isCompleted && <Check size={10} />}
                                </button>
                                <div className="min-w-0 flex-1">
                                  <a
                                    href={res.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={cn(
                                      "text-xs font-semibold hover:underline flex items-center gap-1 text-foreground",
                                      isCompleted && "text-zinc-500 line-through"
                                    )}
                                  >
                                    {res.title}
                                    <ExternalLink size={9} className="text-zinc-600 shrink-0" />
                                  </a>
                                  <span className="block text-[9px] text-zinc-500 mt-0.5">
                                    {res.topicTitle ? `Topic: ${res.topicTitle}` : "General Resource"}
                                    <span className="mx-1">•</span>
                                    <span className="uppercase text-[8px] font-mono font-bold text-zinc-600">
                                      {res.type}
                                    </span>
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings tab */}
      {activeTab === "settings" && (
        <div className="space-y-6 max-w-xl">
          {/* Metadata */}
          <form onSubmit={handleSaveSettings} className="rounded-xl border border-border bg-card/20 p-6 space-y-4">
            <h3 className="text-xs font-bold text-foreground border-b border-border pb-2">Roadmap Details</h3>

            <div className="flex gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Emoji
                </label>
                <input
                  type="text"
                  value={settingsEmoji}
                  onChange={(e) => setSettingsEmoji(e.target.value)}
                  className="w-10 h-10 text-center rounded border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xl"
                />
              </div>

              <div className="flex-1 space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Roadmap Title
                </label>
                <input
                  type="text"
                  value={settingsTitle}
                  onChange={(e) => setSettingsTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xs text-foreground font-semibold"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                Description
              </label>
              <textarea
                value={settingsDesc}
                onChange={(e) => setSettingsDesc(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xs leading-relaxed text-foreground resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={settingsTags}
                onChange={(e) => setSettingsTags(e.target.value)}
                className="w-full h-10 px-3 rounded border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xs text-foreground"
              />
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={mutatingId === "save-settings"}
                className="flex h-9 items-center gap-1.5 rounded bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/95 transition-all shadow-sm cursor-pointer"
              >
                <Save size={13} />
                Save Changes
              </button>
            </div>
          </form>

          {/* Danger zone */}
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 space-y-4">
            <div>
              <h3 className="text-xs font-bold text-red-400">Danger Zone</h3>
              <p className="text-[10px] text-zinc-500 mt-1 leading-relaxed">
                Deleting this roadmap will permanently delete all associated phases, milestones, topics, links, notes, and study sessions. This action is irreversible.
              </p>
            </div>

            <button
              onClick={handleDeleteRoadmap}
              disabled={mutatingId === "delete-roadmap"}
              className="flex h-9 items-center gap-1.5 rounded border border-red-500/20 bg-red-500/10 hover:bg-red-500/25 px-4 text-xs font-semibold text-red-400 transition-all cursor-pointer"
            >
              Delete Roadmap
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
