"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileDropzone } from "@/components/upload/file-dropzone";
import { ParsePreview } from "@/components/upload/parse-preview";
import { ParsedRoadmap } from "@/lib/types";
import { toast } from "sonner";
import { FileText, ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";

export default function UploadPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedRoadmap | null>(null);
  const [fileName, setFileName] = useState<string>("");

  const handleFileSelect = async (file: File) => {
    setIsLoading(true);
    setFileName(file.name);
    
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to parse the file.");
      }

      const data = (await res.json()) as ParsedRoadmap;
      setParsedData(data);
      toast.success("File parsed successfully! Review the structure below.");
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "An error occurred while parsing the file.");
      setParsedData(null);
      setFileName("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async (finalData: ParsedRoadmap) => {
    setIsImporting(true);
    try {
      const res = await fetch("/api/roadmaps", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(finalData),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to import roadmap.");
      }

      const created = await res.json();
      toast.success("Roadmap imported and created successfully!");
      
      // Force reload queries & nav
      router.push(`/roadmaps/${created.id}`);
      router.refresh();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Failed to import roadmap.");
    } finally {
      setIsImporting(false);
    }
  };

  const resetUpload = () => {
    setParsedData(null);
    setFileName("");
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <Link href="/roadmaps" className="hover:text-foreground flex items-center gap-1 transition-colors">
              <ArrowLeft size={12} /> Back to Roadmaps
            </Link>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
            {parsedData ? "Review Parsed Roadmap" : "Import Learning Roadmap"}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {parsedData
              ? `Preview and customize the parsed structure of "${fileName}" before importing.`
              : "Transform any static HTML, Markdown, or JSON roadmap into an interactive dashboard."}
          </p>
        </div>

        {!parsedData && (
          <Link
            href="/roadmaps/new"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-zinc-950 px-3.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-zinc-900 transition-all self-start md:self-auto cursor-pointer"
          >
            <Plus size={13} />
            Create Blank Roadmap
          </Link>
        )}
      </div>

      {parsedData ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <FileText size={14} className="text-primary" />
              <span>
                Parsed file: <strong className="text-foreground">{fileName}</strong>
              </span>
            </div>
            <button
              onClick={resetUpload}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer bg-transparent border-none p-0"
            >
              Reset / Upload Another
            </button>
          </div>

          <ParsePreview initialData={parsedData} onImport={handleImport} isImporting={isImporting} />
        </div>
      ) : (
        <div className="max-w-2xl mx-auto pt-8">
          <FileDropzone onFileSelect={handleFileSelect} isLoading={isLoading} />
        </div>
      )}
    </div>
  );
}
