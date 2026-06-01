"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Map,
  BookOpen,
  FolderCode,
  Timer,
  Settings,
  Menu,
  ChevronLeft,
  Command,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Roadmap } from "@/lib/types";

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, setCommandPaletteOpen } = useUiStore();

  const { data: roadmaps } = useQuery<Roadmap[]>({
    queryKey: ["roadmaps"],
    queryFn: async () => {
      const res = await fetch("/api/roadmaps");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const navItems = [
    { name: "Overview", href: "/", icon: LayoutDashboard },
    { name: "Roadmaps", href: "/roadmaps", icon: Map },
    { name: "Topics", href: "/topics", icon: BookOpen },
    { name: "Projects", href: "/projects", icon: FolderCode },
    { name: "Sessions", href: "/sessions", icon: Timer },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-20 flex flex-col border-r border-border bg-background transition-all duration-300",
        sidebarOpen ? "w-64" : "w-16"
      )}
    >
      {/* Sidebar Header */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-border">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-lg">
            Ω
          </div>
          {sidebarOpen && (
            <span className="text-sm tracking-wider font-bold bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
              LEARNING OS
            </span>
          )}
        </Link>
        {sidebarOpen && (
          <button
            onClick={toggleSidebar}
            className="rounded-lg p-1.5 hover:bg-accent hover:text-accent-foreground text-muted-foreground transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                isActive
                  ? "bg-accent text-accent-foreground border border-white/5"
                  : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
              )}
            >
              <Icon size={18} className={isActive ? "text-primary" : "text-muted-foreground"} />
              {sidebarOpen && <span>{item.name}</span>}
            </Link>
          );
        })}

        {/* Roadmaps list */}
        {sidebarOpen && roadmaps && roadmaps.length > 0 && (
          <div className="pt-4 border-t border-border mt-4">
            <h3 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Recent Roadmaps
            </h3>
            <div className="space-y-1">
              {roadmaps.slice(0, 5).map((roadmap) => {
                const href = `/roadmaps/${roadmap.id}`;
                const isActive = pathname === href;
                return (
                  <Link
                    key={roadmap.id}
                    href={href}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-all",
                      isActive
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span className="text-base">{roadmap.emoji || "🧭"}</span>
                    <span className="truncate">{roadmap.title}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Keyboard Shortcut Hint / Collapsed Toggle */}
      <div className="p-3 border-t border-border flex flex-col gap-2">
        {!sidebarOpen && (
          <button
            onClick={toggleSidebar}
            className="flex h-10 w-full items-center justify-center rounded-lg hover:bg-accent text-muted-foreground cursor-pointer"
          >
            <Menu size={18} />
          </button>
        )}
        {sidebarOpen && (
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="flex items-center justify-between w-full rounded-lg border border-border bg-accent/20 px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent/40 hover:text-foreground transition-all cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Command size={12} />
              Quick search
            </span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-accent px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </kbd>
          </button>
        )}
      </div>
    </aside>
  );
}
