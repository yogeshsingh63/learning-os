"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/stores/ui-store";
import { useKeyboardShortcut } from "@/hooks/use-keyboard";
import { Search, Map, BookOpen, FolderCode, Command, ArrowRight, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchResult {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  url: string;
}

export function CommandPalette() {
  const router = useRouter();
  const { commandPaletteOpen, setCommandPaletteOpen, toggleSidebar } = useUiStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Toggle palette shortcut
  useKeyboardShortcut(["Ctrl", "k"], () => {
    setCommandPaletteOpen(true);
  });

  // Escape to close
  useKeyboardShortcut(["Escape"], () => {
    if (commandPaletteOpen) {
      setCommandPaletteOpen(false);
    }
  });

  // Focus input when opened
  useEffect(() => {
    if (commandPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setResults([]);
    }
  }, [commandPaletteOpen]);

  // Fetch results when query changes
  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
          setSelectedIndex(0);
        }
      } catch (e) {
        console.error("Search fetch error:", e);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  // Navigate using Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!commandPaletteOpen) return;

      const totalItems = query ? results.length : quickActions.length;
      if (totalItems === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % totalItems);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + totalItems) % totalItems);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (query) {
          const selected = results[selectedIndex];
          if (selected) {
            handleNavigation(selected.url);
          }
        } else {
          const action = quickActions[selectedIndex];
          if (action) {
            action.handler();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [commandPaletteOpen, results, selectedIndex, query]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setCommandPaletteOpen(false);
      }
    };

    if (commandPaletteOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [commandPaletteOpen]);

  const handleNavigation = (url: string) => {
    setCommandPaletteOpen(false);
    router.push(url);
  };

  const quickActions = [
    {
      title: "Import Roadmap",
      subtitle: "Upload HTML, MD, or JSON",
      icon: Map,
      handler: () => handleNavigation("/roadmaps/upload"),
    },
    {
      title: "Create Blank Roadmap",
      subtitle: "Start learning from scratch",
      icon: FolderCode,
      handler: () => handleNavigation("/roadmaps/new"),
    },
    {
      title: "Go to Dashboard",
      subtitle: "Overview statistics & streak",
      icon: BookOpen,
      handler: () => handleNavigation("/"),
    },
    {
      title: "Toggle Sidebar",
      subtitle: "Expand or collapse navigation panel",
      icon: Command,
      handler: () => {
        setCommandPaletteOpen(false);
        toggleSidebar();
      },
    },
  ];

  if (!commandPaletteOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4 bg-zinc-950/80 backdrop-blur-sm transition-all">
      <div
        ref={containerRef}
        className="w-full max-w-lg rounded-xl border border-border bg-card/90 shadow-2xl overflow-hidden glass"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3 bg-zinc-950/20">
          <Search size={16} className="text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search roadmaps, topics, projects..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent border-none text-sm text-foreground focus:outline-none focus:ring-0 placeholder:text-zinc-600"
          />
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-[9px] font-medium text-muted-foreground">
            ESC
          </kbd>
        </div>

        {/* Results / Quick Actions */}
        <div className="max-h-[300px] overflow-y-auto p-2">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
              <span className="animate-pulse">Searching...</span>
            </div>
          ) : query ? (
            results.length > 0 ? (
              <div className="space-y-1">
                {results.map((item, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigation(item.url)}
                      className={cn(
                        "w-full flex items-center justify-between text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer",
                        isSelected 
                          ? "bg-accent text-accent-foreground border border-white/5 font-semibold"
                          : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                      )}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        {item.type === "roadmap" && <Map size={14} className="text-blue-400 shrink-0" />}
                        {item.type === "topic" && <BookOpen size={14} className="text-emerald-400 shrink-0" />}
                        {item.type === "project" && <FolderCode size={14} className="text-purple-400 shrink-0" />}
                        
                        <div className="truncate">
                          <p className="font-medium text-foreground truncate">{item.title}</p>
                          <p className="text-[10px] text-muted-foreground truncate mt-0.5">{item.subtitle}</p>
                        </div>
                      </div>
                      {isSelected && <ArrowRight size={12} className="text-muted-foreground" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                <ShieldAlert size={18} className="text-muted-foreground" />
                <p className="text-xs text-muted-foreground">No matches found for "{query}"</p>
              </div>
            )
          ) : (
            // Quick Actions (Empty Query)
            <div className="space-y-1">
              <p className="px-3 py-1 text-[10px] font-bold text-zinc-600 uppercase tracking-wider">
                Quick Actions
              </p>
              {quickActions.map((action, idx) => {
                const isSelected = idx === selectedIndex;
                const Icon = action.icon;
                return (
                  <button
                    key={action.title}
                    onClick={action.handler}
                    className={cn(
                      "w-full flex items-center justify-between text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer",
                      isSelected 
                        ? "bg-accent text-accent-foreground border border-white/5 font-semibold"
                        : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={14} className={isSelected ? "text-primary" : "text-muted-foreground"} />
                      <div>
                        <p className="font-medium text-foreground">{action.title}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{action.subtitle}</p>
                      </div>
                    </div>
                    {isSelected && <ArrowRight size={12} className="text-muted-foreground" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
