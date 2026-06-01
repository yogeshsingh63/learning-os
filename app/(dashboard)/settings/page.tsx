"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings, ShieldCheck, Database, KeyRound, AlertTriangle, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface EnvStatus {
  databaseConnected: boolean;
  openaiKeyConfigured: boolean;
}

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isResetting, setIsResetting] = useState(false);

  const { data: env, isLoading } = useQuery<EnvStatus>({
    queryKey: ["env-status"],
    queryFn: async () => {
      const res = await fetch("/api/settings/env");
      if (!res.ok) throw new Error("Failed to load environment status");
      return res.json();
    },
  });

  const handleReset = async () => {
    if (
      !confirm(
        "WARNING: This will permanently delete ALL imported roadmaps, weekly milestones, learning topics, resource links, project logs, notes, and study sessions. This action cannot be undone. Do you want to proceed?"
      )
    ) {
      return;
    }

    setIsResetting(true);
    try {
      const res = await fetch("/api/settings/reset", {
        method: "POST",
      });

      if (!res.ok) {
        throw new Error("Reset request failed.");
      }

      toast.success("All application data has been wiped successfully!");
      
      // Invalidate queries & redirect
      queryClient.invalidateQueries();
      router.push("/");
      router.refresh();
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to reset application data.");
    } finally {
      setIsResetting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-40 bg-zinc-900 rounded animate-pulse" />
        <div className="space-y-4">
          <div className="h-28 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50 max-w-xl" />
          <div className="h-28 rounded-xl bg-zinc-900/50 animate-pulse border border-border/50 max-w-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-xl">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent flex items-center gap-2">
          <Settings size={20} className="text-primary shrink-0" />
          System Settings
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Review application diagnostic checks and manage your database store.
        </p>
      </div>

      {/* System Status */}
      <div className="rounded-xl border border-border bg-card/25 p-5 space-y-4">
        <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5 border-b border-border/60 pb-2">
          <ShieldCheck size={14} /> Diagnostic Health Check
        </h3>

        <div className="space-y-3.5">
          {/* DB Check */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-zinc-900 border border-border flex items-center justify-center text-muted-foreground">
                <Database size={15} />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">Local PostgreSQL Database</p>
                <p className="text-[10px] text-muted-foreground">Container connection on port 5432</p>
              </div>
            </div>

            {env?.databaseConnected ? (
              <span className="text-[10px] font-mono font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full">
                Connected
              </span>
            ) : (
              <span className="text-[10px] font-mono font-bold bg-red-500/10 border border-red-500/20 text-red-400 px-2.5 py-0.5 rounded-full">
                Error
              </span>
            )}
          </div>

          {/* AI Parser Check */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-zinc-900 border border-border flex items-center justify-center text-muted-foreground">
                <KeyRound size={15} />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">AI Fallback Parser</p>
                <p className="text-[10px] text-muted-foreground">OpenAI gpt-4o-mini translation</p>
              </div>
            </div>

            {env?.openaiKeyConfigured ? (
              <span className="text-[10px] font-mono font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full">
                Enabled
              </span>
            ) : (
              <span className="text-[10px] font-mono font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2.5 py-0.5 rounded-full" title="Skipping AI, using local cheerio/remark heuristics only.">
                Standby
              </span>
            )}
          </div>
        </div>

        {!env?.openaiKeyConfigured && (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] text-amber-400 flex items-start gap-2 leading-relaxed">
            <AlertTriangle size={13} className="shrink-0 mt-0.5" />
            <span>
              <strong>Note:</strong> OpenAI API key is not configured. The application will use custom local cheerio and remark parsing filters to process roadmap uploads. Set <code>OPENAI_API_KEY</code> in <code>.env.local</code> to enable AI fallback processing.
            </span>
          </div>
        )}
      </div>

      {/* Reset Section */}
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert size={20} className="text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-red-400">Application Reset</h3>
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              Wipes out all stored curriculum data, including study timer logs, text notes, and customized roadmaps. Database tables will be completely emptied.
            </p>
          </div>
        </div>

        <button
          onClick={handleReset}
          disabled={isResetting}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 hover:bg-red-500/20 px-4 text-xs font-semibold text-red-400 transition-all cursor-pointer disabled:opacity-50"
        >
          Reset Application Data
        </button>
      </div>
    </div>
  );
}
