"use client";

import { useState, use } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSessionStore } from "@/stores/session-store";
import { useSessionTimer } from "@/hooks/use-session-timer";
import { useKeyboardShortcut } from "@/hooks/use-keyboard";
import { formatTime } from "@/lib/utils";
import { 
  ArrowLeft, ArrowRight, Play, Pause, Square, Check, 
  Trash2, Plus, Edit2, FileText, Link2, ExternalLink, 
  History, Clock, Milestone, Save, AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

interface EnrichedTopic {
  id: string;
  milestoneId: string;
  title: string;
  description: string | null;
  status: string;
  estimatedMinutes: number;
  actualMinutes: number;
  createdAt: string;
  updatedAt: string;
  resources: {
    id: string;
    title: string;
    url: string;
    type: string;
    status: string;
  }[];
  notes: {
    id: string;
    content: string;
    createdAt: string;
  }[];
  studySessions: {
    id: string;
    startedAt: string;
    endedAt: string;
    durationMinutes: number;
  }[];
  progressHistory: {
    id: string;
    fromStatus: string;
    toStatus: string;
    changedAt: string;
  }[];
  prevTopic: { id: string; title: string } | null;
  nextTopic: { id: string; title: string } | null;
  milestone: {
    id: string;
    title: string;
    weekNumber: string | null;
    phase: {
      id: string;
      title: string;
      roadmap: {
        id: string;
        title: string;
        emoji: string | null;
      };
    };
  } | null;
}

export default function TopicDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();

  const { activeSession, startSession, pauseSession, resumeSession, endSession } = useSessionStore();
  const timerSeconds = useSessionTimer();

  // Fetch topic details
  const { data: topic, isLoading, error } = useQuery<EnrichedTopic>({
    queryKey: ["topics", id],
    queryFn: async () => {
      const res = await fetch(`/api/topics/${id}`);
      if (!res.ok) throw new Error("Failed to load topic details");
      return res.json();
    },
  });

  // Edit states
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");

  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [descInput, setDescInput] = useState("");

  const [noteInput, setNoteInput] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const [resTitle, setResTitle] = useState("");
  const [resUrl, setResUrl] = useState("");
  const [resType, setResType] = useState("link");
  const [isAddingRes, setIsAddingRes] = useState(false);

  const [showStopConfirm, setShowStopConfirm] = useState(false);

  // Keyboard shortcut Ctrl+Enter to save note
  useKeyboardShortcut(["Ctrl", "Enter"], () => {
    if (noteInput.trim()) {
      handleSaveNote();
    }
  });

  const refreshTopic = () => {
    queryClient.invalidateQueries({ queryKey: ["topics", id] });
    queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    if (topic?.milestone?.phase?.roadmap?.id) {
      queryClient.invalidateQueries({ queryKey: ["roadmaps", topic.milestone.phase.roadmap.id] });
    }
  };

  // ----------------------------------------------------
  // Title / Description Renames
  // ----------------------------------------------------
  const handleSaveTitle = async () => {
    if (!titleInput.trim()) return;
    try {
      const res = await fetch(`/api/topics/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: titleInput.trim() }),
      });
      if (!res.ok) throw new Error();
      toast.success("Title updated!");
      setIsEditingTitle(false);
      refreshTopic();
    } catch {
      toast.error("Failed to update title.");
    }
  };

  const handleSaveDesc = async () => {
    try {
      const res = await fetch(`/api/topics/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: descInput.trim() || null }),
      });
      if (!res.ok) throw new Error();
      toast.success("Description updated!");
      setIsEditingDesc(false);
      refreshTopic();
    } catch {
      toast.error("Failed to update description.");
    }
  };

  // ----------------------------------------------------
  // Notes CRUD
  // ----------------------------------------------------
  const handleSaveNote = async () => {
    if (!noteInput.trim()) return;
    setIsSavingNote(true);
    try {
      const res = await fetch(`/api/topics/${id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: noteInput.trim() }),
      });
      if (!res.ok) throw new Error();
      toast.success("Note saved successfully!");
      setNoteInput("");
      refreshTopic();
    } catch {
      toast.error("Failed to save note.");
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm("Are you sure you want to delete this note?")) return;
    try {
      const res = await fetch(`/api/notes/${noteId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Note deleted.");
      refreshTopic();
    } catch {
      toast.error("Failed to delete note.");
    }
  };

  // ----------------------------------------------------
  // Resources CRUD
  // ----------------------------------------------------
  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resUrl.trim()) return;
    setIsAddingRes(true);
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: id,
          title: resTitle.trim(),
          url: resUrl.trim(),
          type: resType,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Resource added successfully!");
      setResTitle("");
      setResUrl("");
      refreshTopic();
    } catch {
      toast.error("Failed to add resource.");
    } finally {
      setIsAddingRes(false);
    }
  };

  const handleDeleteResource = async (resId: string) => {
    try {
      const res = await fetch(`/api/resources/${resId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Resource removed.");
      refreshTopic();
    } catch {
      toast.error("Failed to delete resource.");
    }
  };

  const handleToggleResource = async (resId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "not_started" : "completed";
    try {
      const res = await fetch(`/api/resources/${resId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error();
      refreshTopic();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  // ----------------------------------------------------
  // Status Toggle
  // ----------------------------------------------------
  const handleToggleStatus = async () => {
    if (!topic) return;
    const nextStatus = topic.status === "completed" ? "not_started" : "completed";
    try {
      const res = await fetch(`/api/topics/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error();
      toast.success(nextStatus === "completed" ? "Topic completed!" : "Topic reset.");
      refreshTopic();
    } catch {
      toast.error("Failed to change status.");
    }
  };

  // ----------------------------------------------------
  // Timer Stop session saving
  // ----------------------------------------------------
  const handleFinishSession = async (markComplete: boolean) => {
    try {
      const now = new Date().toISOString();
      const durationMinutes = Math.max(1, Math.round(timerSeconds / 60));

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: id,
          startedAt: activeSession?.startedAt,
          endedAt: now,
          durationMinutes,
          markComplete,
        }),
      });

      if (!res.ok) throw new Error();
      toast.success(markComplete ? "Logged study session & marked completed!" : "Logged study session!");
      endSession();
      setShowStopConfirm(false);
      refreshTopic();
    } catch {
      toast.error("Failed to log study session.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-32 bg-zinc-900 rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-44 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
            <div className="h-80 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          </div>
          <div className="space-y-6">
            <div className="h-32 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
            <div className="h-48 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center space-y-3 max-w-md mx-auto">
        <AlertCircle size={32} className="mx-auto text-red-400" />
        <h3 className="text-sm font-semibold text-foreground">Topic not found</h3>
        <p className="text-xs text-muted-foreground">The topic may have been deleted or does not exist.</p>
        <Link href="/" className="inline-flex h-8 items-center bg-zinc-900 border border-border px-4 rounded text-xs text-foreground font-semibold">
          Go Home
        </Link>
      </div>
    );
  }

  const isTicking = activeSession?.topicId === id;
  const isCompleted = topic.status === "completed";
  const isInProgress = topic.status === "in_progress";

  return (
    <div className="space-y-6">
      {/* Breadcrumbs / Nav */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav className="flex items-center space-x-2 text-xs text-muted-foreground">
          {topic.milestone?.phase?.roadmap && (
            <>
              <Link href={`/roadmaps/${topic.milestone.phase.roadmap.id}`} className="hover:text-foreground transition-colors">
                {topic.milestone.phase.roadmap.emoji || "🧭"} {topic.milestone.phase.roadmap.title}
              </Link>
              <span className="text-zinc-700">/</span>
              <span className="text-zinc-500">
                {topic.milestone.weekNumber || topic.milestone.title}
              </span>
            </>
          )}
        </nav>

        {/* Previous / Next Topic Sibling Navigation */}
        <div className="flex items-center gap-2">
          {topic.prevTopic && (
            <Link
              href={`/topics/${topic.prevTopic.id}`}
              className="flex h-8 items-center gap-1 rounded bg-zinc-900 border border-border hover:bg-zinc-800 px-3 text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all"
            >
              <ArrowLeft size={10} /> Prev
            </Link>
          )}
          {topic.nextTopic && (
            <Link
              href={`/topics/${topic.nextTopic.id}`}
              className="flex h-8 items-center gap-1 rounded bg-zinc-900 border border-border hover:bg-zinc-800 px-3 text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all"
            >
              Next <ArrowRight size={10} />
            </Link>
          )}
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (65%) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Title and Description */}
          <div className="rounded-xl border border-border bg-card/20 p-5 space-y-4">
            <div className="group relative">
              {isEditingTitle ? (
                <div className="flex items-center gap-1.5 max-w-xl">
                  <input
                    type="text"
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    className="h-9 px-3 border border-border bg-background rounded-lg text-sm font-bold focus:outline-none w-full"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveTitle}
                    className="h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsEditingTitle(false)}
                    className="h-9 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-zinc-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <h1
                  onClick={() => {
                    setTitleInput(topic.title);
                    setIsEditingTitle(true);
                  }}
                  className="text-lg md:text-xl font-bold tracking-tight text-foreground cursor-pointer hover:underline flex items-center gap-2"
                >
                  {topic.title}
                  <Edit2 size={12} className="text-zinc-600 opacity-0 group-hover:opacity-100" />
                </h1>
              )}
            </div>

            <div className="group relative">
              {isEditingDesc ? (
                <div className="space-y-2">
                  <textarea
                    value={descInput}
                    onChange={(e) => setDescInput(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border border-border bg-background rounded-lg text-xs leading-relaxed focus:outline-none resize-none"
                    autoFocus
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => setIsEditingDesc(false)}
                      className="h-8 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-zinc-900"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveDesc}
                      className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <p
                  onClick={() => {
                    setDescInput(topic.description || "");
                    setIsEditingDesc(true);
                  }}
                  className="text-xs text-muted-foreground leading-relaxed cursor-pointer hover:underline hover:text-foreground"
                >
                  {topic.description || "No topic description. Click to add a description..."}
                </p>
              )}
            </div>
          </div>

          {/* Notes Panel */}
          <div className="rounded-xl border border-border bg-card/20 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <FileText size={13} /> Markdown Study Notes
              </h3>
              <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-zinc-900 px-1.5 font-mono text-[9px] font-medium text-zinc-500">
                Ctrl + Enter to save
              </kbd>
            </div>

            <div className="space-y-3">
              <textarea
                placeholder="Write down your learning notes, code snippets, or definitions in Markdown format..."
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                rows={4}
                className="w-full px-3.5 py-2.5 border border-border bg-background rounded-xl text-xs leading-relaxed font-mono focus:outline-none"
              />
              <div className="flex items-center justify-end">
                <button
                  onClick={handleSaveNote}
                  disabled={isSavingNote || !noteInput.trim()}
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/95 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Save size={13} />
                  {isSavingNote ? "Saving..." : "Save Note"}
                </button>
              </div>
            </div>

            {/* Notes List */}
            {topic.notes && topic.notes.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-border/30">
                {topic.notes.map((note) => (
                  <div key={note.id} className="rounded-lg border border-border/40 bg-zinc-950/25 p-3.5 space-y-2 group relative">
                    <button
                      onClick={() => handleDeleteNote(note.id)}
                      className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 rounded transition-all cursor-pointer"
                      title="Delete Note"
                    >
                      <Trash2 size={11} />
                    </button>
                    <p className="text-[11px] text-zinc-300 leading-relaxed font-mono whitespace-pre-wrap leading-relaxed select-text">
                      {note.content}
                    </p>
                    <span className="text-[8px] font-mono text-zinc-500 uppercase block">
                      Saved {new Date(note.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Resources Center for this topic */}
          <div className="rounded-xl border border-border bg-card/20 p-5 space-y-4">
            <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5 border-b border-border/60 pb-2">
              <Link2 size={13} /> Learning Resources
            </h3>

            {/* List of current resources */}
            <div className="space-y-2">
              {topic.resources.map((res) => {
                const isCompleted = res.status === "completed";
                return (
                  <div
                    key={res.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border/40 bg-zinc-950/30 group hover:border-zinc-800 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <button
                        onClick={() => handleToggleResource(res.id, res.status)}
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
                        <span className="block text-[8px] font-mono font-bold text-zinc-500 uppercase mt-0.5">
                          {res.type}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteResource(res.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 rounded transition-all cursor-pointer"
                      title="Remove Resource"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                );
              })}
              {topic.resources.length === 0 && (
                <div className="text-xs text-muted-foreground/60 italic py-2">
                  No resources added to this topic. Add one below.
                </div>
              )}
            </div>

            {/* Form to add resource */}
            <form onSubmit={handleAddResource} className="pt-3 border-t border-border/30 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Resource Title"
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                required
                className="h-9 px-3 border border-border bg-background rounded-lg text-xs"
              />
              <input
                type="text"
                placeholder="URL (https://...)"
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                required
                className="h-9 px-3 border border-border bg-background rounded-lg text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value)}
                  className="h-9 px-2 border border-border bg-background rounded-lg text-xs flex-1"
                >
                  <option value="link">Link</option>
                  <option value="video">Video</option>
                  <option value="documentation">Docs</option>
                  <option value="book">Book</option>
                  <option value="article">Article</option>
                </select>
                <button
                  type="submit"
                  disabled={isAddingRes}
                  className="h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer shrink-0"
                >
                  <Plus size={14} />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right column (35% - Sticky) */}
        <div className="space-y-6">
          {/* Status Panel */}
          <div className="rounded-xl border border-border bg-card/20 p-4 space-y-3">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Status</h3>
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold border capitalize",
                  isCompleted
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                    : isInProgress
                    ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                    : "bg-zinc-500/10 border-zinc-500/20 text-zinc-400"
                )}
              >
                {topic.status.replace("_", " ")}
              </span>

              <button
                onClick={handleToggleStatus}
                className={cn(
                  "flex h-8 items-center gap-1 rounded px-3 text-xs font-semibold cursor-pointer transition-all border",
                  isCompleted
                    ? "border-border bg-zinc-950 text-muted-foreground hover:text-foreground"
                    : "border-primary bg-primary text-primary-foreground hover:bg-primary/95 shadow-sm"
                )}
              >
                {isCompleted ? "Reset Progress" : "Mark Completed"}
              </button>
            </div>
          </div>

          {/* Session Timer Widget */}
          <div className="rounded-xl border border-border bg-card/20 p-4 space-y-4">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={12} /> Study Session
            </h3>

            {isTicking ? (
              <div className="space-y-3">
                {showStopConfirm ? (
                  <div className="space-y-3">
                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                      You studied for <span className="font-semibold text-foreground">{Math.max(1, Math.round(timerSeconds / 60))}m</span>.
                      Did you complete the topic?
                    </p>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setShowStopConfirm(false);
                          resumeSession();
                        }}
                        className="px-2 py-1 text-[9px] font-medium border border-border rounded"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleFinishSession(false)}
                        className="px-2 py-1 text-[9px] font-medium bg-zinc-900 border border-border rounded"
                      >
                        No, log time
                      </button>
                      <button
                        onClick={() => handleFinishSession(true)}
                        className="px-2 py-1 text-[9px] font-semibold bg-primary text-primary-foreground rounded"
                      >
                        Yes, complete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-base font-mono font-bold text-foreground animate-pulse">
                      {formatTime(timerSeconds)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {activeSession.isPaused ? (
                        <button
                          onClick={resumeSession}
                          className="h-7 w-7 flex items-center justify-center rounded border border-border hover:bg-zinc-800 text-foreground cursor-pointer"
                        >
                          <Play size={10} fill="currentColor" />
                        </button>
                      ) : (
                        <button
                          onClick={pauseSession}
                          className="h-7 w-7 flex items-center justify-center rounded border border-border hover:bg-zinc-800 text-foreground cursor-pointer"
                        >
                          <Pause size={10} fill="currentColor" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          pauseSession();
                          setShowStopConfirm(true);
                        }}
                        className="h-7 w-7 flex items-center justify-center rounded border border-red-500/20 bg-red-500/10 text-red-400 cursor-pointer"
                      >
                        <Square size={9} fill="currentColor" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={() => startSession(topic.id, topic.title, topic.milestone?.phase?.roadmap?.id || "")}
                  disabled={!!activeSession}
                  className="w-full flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/95 transition-all shadow-sm disabled:opacity-40 cursor-pointer"
                >
                  <Play size={11} fill="currentColor" />
                  Start Timer
                </button>
                {activeSession && (
                  <p className="text-[9px] text-zinc-500 text-center leading-relaxed">
                    Another session is currently running for topic: <strong className="text-foreground truncate block max-w-full">"{activeSession.topicTitle}"</strong>.
                  </p>
                )}
              </div>
            )}

            {/* Study stats */}
            <div className="pt-3 border-t border-border/30 flex items-center justify-between text-xs text-muted-foreground">
              <span>Total studied:</span>
              <span className="font-mono font-semibold text-foreground">{topic.actualMinutes}m</span>
            </div>
          </div>

          {/* Sibling Metadata info */}
          {topic.milestone && (
            <div className="rounded-xl border border-border bg-card/20 p-4 space-y-3">
              <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1"><Milestone size={11} /> Location</h3>
              <div className="text-xs space-y-1.5 leading-relaxed text-muted-foreground">
                <p>
                  Roadmap:{" "}
                  <strong className="text-foreground">
                    {topic.milestone.phase.roadmap.title}
                  </strong>
                </p>
                <p>
                  Phase:{" "}
                  <strong className="text-foreground">
                    {topic.milestone.phase.title}
                  </strong>
                </p>
                <p>
                  Week/Unit:{" "}
                  <strong className="text-foreground">
                    {topic.milestone.weekNumber || topic.milestone.title}
                  </strong>
                </p>
              </div>
            </div>
          )}

          {/* Progress Audit Timeline */}
          <div className="rounded-xl border border-border bg-card/20 p-4 space-y-4">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <History size={12} /> Audit Trail
            </h3>

            <div className="space-y-4 relative pl-3.5 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-[1px] before:bg-zinc-800">
              {topic.progressHistory.map((log) => (
                <div key={log.id} className="relative space-y-0.5">
                  {/* Timeline bullet */}
                  <span className="absolute -left-[16px] top-1.5 w-1.5 h-1.5 rounded-full bg-zinc-700 border border-zinc-950" />
                  <p className="text-[10px] font-semibold text-foreground capitalize">
                    {log.toStatus.replace("_", " ")}
                  </p>
                  <p className="text-[9px] text-zinc-500 font-mono">
                    {new Date(log.changedAt).toLocaleString()}
                  </p>
                </div>
              ))}
              {topic.progressHistory.length === 0 && (
                <div className="text-[10px] text-zinc-600 italic py-2">
                  No state transitions recorded.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
