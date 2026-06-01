"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUiStore } from "@/stores/ui-store";
import { Search, Plus, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

export function Topbar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, setCommandPaletteOpen } = useUiStore();

  // Generate breadcrumbs from pathname
  const paths = pathname?.split("/").filter(Boolean) || [];
  const breadcrumbs = paths.map((path, idx) => {
    const href = "/" + paths.slice(0, idx + 1).join("/");
    // Capitalize and clean up ids
    let label = path;
    if (path.length > 20 && (path.includes("-") || path.match(/[0-9]/))) {
      label = "Details"; // Simple fallback for UUIDs/CUIDs
    } else {
      label = path.charAt(0).toUpperCase() + path.slice(1).replace("-", " ");
    }
    const isLast = idx === paths.length - 1;
    return { href, label, isLast };
  });

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-background/50 px-6 backdrop-blur-md">
      <div className="flex items-center gap-4">
        {/* Mobile menu trigger */}
        <button
          onClick={toggleSidebar}
          className={cn(
            "rounded-lg p-1.5 hover:bg-accent hover:text-accent-foreground text-muted-foreground transition-colors cursor-pointer block",
            sidebarOpen ? "md:hidden" : ""
          )}
        >
          <Menu size={16} />
        </button>

        {/* Breadcrumbs */}
        <nav className="flex items-center space-x-2 text-xs md:text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          {breadcrumbs.map((bc) => (
            <span key={bc.href} className="flex items-center space-x-2">
              <span className="text-zinc-700">/</span>
              {bc.isLast ? (
                <span className="font-medium text-foreground truncate max-w-[120px] md:max-w-xs">{bc.label}</span>
              ) : (
                <Link href={bc.href} className="hover:text-foreground transition-colors truncate max-w-[100px]">
                  {bc.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {/* Search trigger button */}
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background hover:bg-accent text-muted-foreground transition-colors md:w-36 md:justify-start md:px-3 md:gap-2 cursor-pointer"
        >
          <Search size={15} />
          <span className="hidden md:inline text-xs text-muted-foreground">Search...</span>
        </button>

        {/* New Roadmap button */}
        <Link
          href="/roadmaps/upload"
          className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm shadow-black/20"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">Import Roadmap</span>
        </Link>
      </div>
    </header>
  );
}
