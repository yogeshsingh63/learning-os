"use client";

import { useState, useRef, DragEvent, ChangeEvent } from "react";
import { Upload, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}

export function FileDropzone({ onFileSelect, isLoading }: FileDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    const allowed = ["html", "htm", "md", "markdown", "json"];
    
    if (!ext || !allowed.includes(ext)) {
      setError("Unsupported file format. Please upload .html, .md, or .json.");
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds 5MB size limit.");
      return false;
    }

    setError(null);
    return true;
  };

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        onFileSelect(file);
      }
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        onFileSelect(file);
      }
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center transition-all cursor-pointer",
          isDragActive
            ? "border-primary bg-primary/5 scale-[0.99]"
            : "border-border bg-card/45 hover:border-zinc-700 hover:bg-card/65",
          isLoading && "pointer-events-none opacity-50"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".html,.htm,.md,.markdown,.json"
          onChange={handleChange}
          disabled={isLoading}
        />

        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-border text-muted-foreground mb-4">
          <Upload size={20} className={cn(isDragActive && "text-primary animate-pulse")} />
        </div>

        <h3 className="text-sm font-semibold mb-1.5 text-foreground">
          {isLoading ? "Analyzing file..." : "Upload a roadmap file"}
        </h3>
        <p className="text-xs text-muted-foreground max-w-xs mb-6">
          Drag & drop your roadmap file here, or click to browse. Supports HTML, Markdown, or JSON.
        </p>

        <div className="flex items-center gap-4 text-[10px] font-mono text-zinc-500 bg-zinc-950 px-3 py-1.5 rounded-lg border border-border">
          <span>MAX 5MB</span>
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
          <span>HTML, MD, JSON</span>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs text-red-400">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
