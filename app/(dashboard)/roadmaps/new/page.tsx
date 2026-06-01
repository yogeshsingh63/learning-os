"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Sparkles } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function CreateRoadmapPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState("🧭");
  const [tagsStr, setTagsStr] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Please enter a roadmap title.");
      return;
    }

    setIsSubmitting(true);
    try {
      const tags = tagsStr
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      const res = await fetch("/api/roadmaps", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          emoji: emoji.trim() || "🧭",
          tags,
          phases: [], // creates a blank roadmap
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create roadmap.");
      }

      const created = await res.json();
      toast.success("Roadmap created successfully!");
      
      // Refresh local queries & nav sidebar
      queryClient.invalidateQueries({ queryKey: ["roadmaps"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });

      router.push(`/roadmaps/${created.id}`);
      router.refresh();
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to create roadmap.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-3 transition-colors"
        >
          <ArrowLeft size={12} /> Back to Roadmaps
        </Link>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent flex items-center gap-2">
          <Sparkles size={18} className="text-primary shrink-0" />
          Create Roadmap
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Create an empty syllabus and construct your learning milestones manually.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card/30 p-6 space-y-4">
        {/* Title & Emoji */}
        <div className="flex gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
              Emoji
            </label>
            <input
              type="text"
              placeholder="🧭"
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              className="w-11 h-11 text-center rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xl font-bold"
            />
          </div>

          <div className="flex-1 space-y-1.5">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
              Roadmap Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Distributed Systems Engineering"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xs text-foreground font-semibold"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
            Description
          </label>
          <textarea
            placeholder="What is the goal of this study track? Summarize your target competencies."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xs leading-relaxed text-foreground resize-none"
          />
        </div>

        {/* Tags */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
            Tags (comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g. backend, system-design, hard"
            value={tagsStr}
            onChange={(e) => setTagsStr(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xs text-foreground"
          />
        </div>

        {/* Actions */}
        <div className="pt-2 flex items-center justify-end gap-3 border-t border-border/30 mt-4">
          <Link
            href="/roadmaps"
            className="flex h-9 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-zinc-900 transition-all cursor-pointer"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || !title.trim()}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/95 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Save size={13} />
            {isSubmitting ? "Creating..." : "Create Roadmap"}
          </button>
        </div>
      </form>
    </div>
  );
}
