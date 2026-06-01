"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { sidebarOpen } = useUiStore();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Container */}
      <div
        className={cn(
          "flex flex-col min-h-screen transition-all duration-300",
          sidebarOpen ? "pl-64" : "pl-16"
        )}
      >
        {/* Topbar */}
        <Topbar />

        {/* Content Area */}
        <main className="flex-1 p-6 relative overflow-hidden">
          {/* Ambient glow backgrounds */}
          <div className="glow-bg -top-40 -left-40 w-96 h-96 rounded-full" />
          <div className="glow-bg -bottom-40 -right-40 w-96 h-96 rounded-full" />
          
          <div className="relative z-0 max-w-6xl mx-auto w-full h-full">
            {children}
          </div>
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette />
    </div>
  );
}

