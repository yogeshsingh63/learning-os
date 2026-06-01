"use client";

import { ShieldCheck, ShieldAlert, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfidenceBadgeProps {
  score: number;
}

export function ConfidenceBadge({ score }: ConfidenceBadgeProps) {
  let colorClass = "";
  let text = "";
  let Icon = Shield;

  if (score >= 80) {
    colorClass = "bg-emerald-500/10 border-emerald-500/20 text-emerald-400";
    text = `High Confidence (${score}%)`;
    Icon = ShieldCheck;
  } else if (score >= 50) {
    colorClass = "bg-amber-500/10 border-amber-500/20 text-amber-400";
    text = `Medium Confidence (${score}%)`;
    Icon = Shield;
  } else {
    colorClass = "bg-red-500/10 border-red-500/20 text-red-400";
    text = `Low Confidence (${score}%)`;
    Icon = ShieldAlert;
  }

  return (
    <div className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium font-mono", colorClass)}>
      <Icon size={12} />
      <span>{text}</span>
    </div>
  );
}
