"use client";

import { useState } from "react";
import { ParsedRoadmap, ParsedPhase, ParsedMilestone, ParsedTopic, ParsedResource, ParsedProject } from "@/lib/types";
import { ConfidenceBadge } from "./confidence-badge";
import { 
  AlertTriangle, Save, Trash2, Plus, Edit2, 
  ChevronDown, ChevronRight, Link2, BookOpen, 
  Terminal, Sparkles, FolderCode
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ParsePreviewProps {
  initialData: ParsedRoadmap;
  onImport: (data: ParsedRoadmap) => void;
  isImporting: boolean;
}

export function ParsePreview({ initialData, onImport, isImporting }: ParsePreviewProps) {
  const [data, setData] = useState<ParsedRoadmap>(initialData);
  const [collapsedPhases, setCollapsedPhases] = useState<Record<number, boolean>>({});

  const togglePhase = (phaseIdx: number) => {
    setCollapsedPhases((prev) => ({ ...prev, [phaseIdx]: !prev[phaseIdx] }));
  };

  // ----------------------------------------------------
  // Root Level Updates
  // ----------------------------------------------------
  const updateTitle = (val: string) => {
    setData((prev) => ({ ...prev, title: val }));
  };

  const updateDescription = (val: string) => {
    setData((prev) => ({ ...prev, description: val }));
  };

  const updateEmoji = (val: string) => {
    setData((prev) => ({ ...prev, emoji: val }));
  };

  // ----------------------------------------------------
  // Phase Level CRUD
  // ----------------------------------------------------
  const addPhase = () => {
    setData((prev) => {
      const phases = [...prev.phases];
      phases.push({
        title: `Phase ${phases.length + 1}`,
        description: "",
        order: phases.length + 1,
        color: "blue",
        milestones: [],
      });
      return { ...prev, phases };
    });
  };

  const updatePhase = (phaseIdx: number, fields: Partial<ParsedPhase>) => {
    setData((prev) => {
      const phases = [...prev.phases];
      phases[phaseIdx] = { ...phases[phaseIdx], ...fields };
      return { ...prev, phases };
    });
  };

  const deletePhase = (phaseIdx: number) => {
    setData((prev) => {
      const phases = prev.phases.filter((_, idx) => idx !== phaseIdx);
      // Re-order remaining phases
      const updatedPhases = phases.map((phase, idx) => ({
        ...phase,
        order: idx + 1,
      }));
      return { ...prev, phases: updatedPhases };
    });
  };

  // ----------------------------------------------------
  // Milestone Level CRUD
  // ----------------------------------------------------
  const addMilestone = (phaseIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      milestones.push({
        title: `New Milestone`,
        weekNumber: `Week ${String(milestones.length + 1).padStart(2, "0")}`,
        order: milestones.length + 1,
        description: "",
        topics: [],
        resources: [],
        projects: [],
      });
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const updateMilestone = (phaseIdx: number, msIdx: number, fields: Partial<ParsedMilestone>) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      milestones[msIdx] = { ...milestones[msIdx], ...fields };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const deleteMilestone = (phaseIdx: number, msIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = phases[phaseIdx].milestones
        .filter((_, idx) => idx !== msIdx)
        .map((ms, idx) => ({ ...ms, order: idx + 1 }));
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  // ----------------------------------------------------
  // Topic Level CRUD
  // ----------------------------------------------------
  const addTopic = (phaseIdx: number, msIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const topics = [...(milestones[msIdx].topics || [])];
      topics.push({ title: "New Topic" });
      milestones[msIdx] = { ...milestones[msIdx], topics };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const updateTopic = (phaseIdx: number, msIdx: number, topicIdx: number, fields: Partial<ParsedTopic>) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const topics = [...(milestones[msIdx].topics || [])];
      topics[topicIdx] = { ...topics[topicIdx], ...fields };
      milestones[msIdx] = { ...milestones[msIdx], topics };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const deleteTopic = (phaseIdx: number, msIdx: number, topicIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const topics = (milestones[msIdx].topics || []).filter((_, idx) => idx !== topicIdx);
      milestones[msIdx] = { ...milestones[msIdx], topics };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  // ----------------------------------------------------
  // Resource Level CRUD
  // ----------------------------------------------------
  const addResource = (phaseIdx: number, msIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const resources = [...(milestones[msIdx].resources || [])];
      resources.push({
        title: "New Resource Link",
        url: "https://",
        type: "link",
      });
      milestones[msIdx] = { ...milestones[msIdx], resources };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const updateResource = (phaseIdx: number, msIdx: number, resIdx: number, fields: Partial<ParsedResource>) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const resources = [...(milestones[msIdx].resources || [])];
      resources[resIdx] = { ...resources[resIdx], ...fields };
      milestones[msIdx] = { ...milestones[msIdx], resources };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const deleteResource = (phaseIdx: number, msIdx: number, resIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const resources = (milestones[msIdx].resources || []).filter((_, idx) => idx !== resIdx);
      milestones[msIdx] = { ...milestones[msIdx], resources };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  // ----------------------------------------------------
  // Project Level CRUD
  // ----------------------------------------------------
  const addProject = (phaseIdx: number, msIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const projects = [...(milestones[msIdx].projects || [])];
      projects.push({
        title: "New Project",
        description: "",
        techStack: [],
      });
      milestones[msIdx] = { ...milestones[msIdx], projects };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const updateProject = (phaseIdx: number, msIdx: number, projIdx: number, fields: Partial<ParsedProject>) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const projects = [...(milestones[msIdx].projects || [])];
      projects[projIdx] = { ...projects[projIdx], ...fields };
      milestones[msIdx] = { ...milestones[msIdx], projects };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  const deleteProject = (phaseIdx: number, msIdx: number, projIdx: number) => {
    setData((prev) => {
      const phases = [...prev.phases];
      const milestones = [...phases[phaseIdx].milestones];
      const projects = (milestones[msIdx].projects || []).filter((_, idx) => idx !== projIdx);
      milestones[msIdx] = { ...milestones[msIdx], projects };
      phases[phaseIdx] = { ...phases[phaseIdx], milestones };
      return { ...prev, phases };
    });
  };

  return (
    <div className="space-y-6">
      {/* Parsing Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card/25 p-4">
        <div className="flex items-center gap-3">
          {data.confidence !== undefined && <ConfidenceBadge score={data.confidence} />}
          <div className="text-xs text-muted-foreground">
            Phases: <span className="font-semibold text-foreground">{data.phases.length}</span>
            <span className="mx-2">•</span>
            Weeks/Milestones:{" "}
            <span className="font-semibold text-foreground">
              {data.phases.reduce((acc, p) => acc + p.milestones.length, 0)}
            </span>
          </div>
        </div>

        <button
          onClick={() => onImport(data)}
          disabled={isImporting || data.phases.length === 0}
          className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/95 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <Save size={14} />
          {isImporting ? "Saving Roadmap..." : "Confirm & Import Roadmap"}
        </button>
      </div>

      {/* Warnings Banner */}
      {data.warnings && data.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-amber-400 space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={15} />
            <span>Parser Warning</span>
          </div>
          <ul className="list-disc pl-4 space-y-1">
            {data.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Metadata Edit Card */}
      <div className="rounded-xl border border-border bg-card/30 p-5 space-y-4">
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="🧭"
            value={data.emoji || ""}
            onChange={(e) => updateEmoji(e.target.value)}
            className="w-10 h-10 text-center rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xl"
          />
          <input
            type="text"
            placeholder="Roadmap Title"
            value={data.title}
            onChange={(e) => updateTitle(e.target.value)}
            className="flex-1 h-10 px-3 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-sm font-semibold"
          />
        </div>
        <textarea
          placeholder="Roadmap Description..."
          value={data.description || ""}
          onChange={(e) => updateDescription(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring text-xs leading-relaxed resize-y"
        />
      </div>

      {/* Phases List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h2 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">Roadmap Structure</h2>
          <button
            onClick={addPhase}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <Plus size={14} /> Add Phase
          </button>
        </div>

        {data.phases.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
            No phases defined yet. Click "Add Phase" to begin building.
          </div>
        ) : (
          data.phases.map((phase, pIdx) => {
            const isCollapsed = collapsedPhases[pIdx];
            return (
              <div key={pIdx} className="rounded-xl border border-border bg-card/20 overflow-hidden">
                {/* Phase Header */}
                <div className="flex items-center justify-between p-3.5 bg-zinc-950/40 border-b border-border">
                  <div className="flex items-center gap-3 flex-1">
                    <button
                      onClick={() => togglePhase(pIdx)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                    </button>
                    <input
                      type="text"
                      value={phase.title}
                      onChange={(e) => updatePhase(pIdx, { title: e.target.value })}
                      placeholder="Phase Title"
                      className="h-8 px-2 rounded border border-border bg-background text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-ring max-w-[240px] md:max-w-md w-full"
                    />
                    <select
                      value={phase.color || "zinc"}
                      onChange={(e) => updatePhase(pIdx, { color: e.target.value })}
                      className="h-8 px-1.5 rounded border border-border bg-background text-[11px] focus:outline-none focus:ring-1 focus:ring-ring text-muted-foreground"
                    >
                      <option value="blue">Blue</option>
                      <option value="indigo">Indigo</option>
                      <option value="purple">Purple</option>
                      <option value="emerald">Emerald</option>
                      <option value="amber">Amber</option>
                      <option value="rose">Rose</option>
                      <option value="zinc">Zinc</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => addMilestone(pIdx)}
                      className="flex h-7 items-center gap-1 rounded bg-zinc-900 border border-border hover:bg-zinc-800 px-2 text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                    >
                      <Plus size={10} /> Add Week
                    </button>
                    <button
                      onClick={() => deletePhase(pIdx)}
                      className="rounded p-1 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors cursor-pointer"
                      title="Delete Phase"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Phase Body */}
                {!isCollapsed && (
                  <div className="p-4 space-y-4 bg-zinc-950/10">
                    <input
                      type="text"
                      value={phase.description || ""}
                      onChange={(e) => updatePhase(pIdx, { description: e.target.value })}
                      placeholder="Phase subtitle or week scope (e.g. Weeks 1–4 · Foundations)"
                      className="w-full h-8 px-2.5 rounded border border-border bg-background/50 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring"
                    />

                    {phase.milestones.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-border py-6 text-center text-[11px] text-muted-foreground">
                        No weeks defined. Click "+ Add Week" above.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {phase.milestones.map((ms, msIdx) => (
                          <div key={msIdx} className="rounded-lg border border-border/80 bg-zinc-950/20 p-3.5 space-y-3 relative">
                            {/* Milestone Header */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2 flex-1">
                                <input
                                  type="text"
                                  value={ms.weekNumber || ""}
                                  onChange={(e) => updateMilestone(pIdx, msIdx, { weekNumber: e.target.value })}
                                  placeholder="Week 01"
                                  className="h-7 w-20 px-1.5 rounded border border-border bg-background text-[10px] font-mono font-bold focus:outline-none focus:ring-1 focus:ring-ring text-center"
                                />
                                <input
                                  type="text"
                                  value={ms.title}
                                  onChange={(e) => updateMilestone(pIdx, msIdx, { title: e.target.value })}
                                  placeholder="Week Title"
                                  className="h-7 px-2 rounded border border-border bg-background text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-ring flex-1"
                                />
                              </div>

                              <button
                                onClick={() => deleteMilestone(pIdx, msIdx)}
                                className="rounded p-1 hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors cursor-pointer"
                                title="Delete Week"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>

                            {/* Milestone Description / Terminal quote */}
                            <div className="flex items-center gap-1.5 bg-background/45 border border-border rounded px-2.5 py-1.5 text-[10px] font-mono text-zinc-400">
                              <Terminal size={11} className="text-zinc-600 shrink-0" />
                              <input
                                type="text"
                                value={ms.description || ""}
                                onChange={(e) => updateMilestone(pIdx, msIdx, { description: e.target.value })}
                                placeholder="Terminal log or week focus comment..."
                                className="flex-1 bg-transparent border-none p-0 focus:outline-none focus:ring-0 placeholder:text-zinc-700"
                              />
                            </div>

                            {/* Grid of Topics / Projects / Resources */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                              {/* Topics Column */}
                              <div className="space-y-2">
                                <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-muted-foreground uppercase border-b border-border/40 pb-1">
                                  <span className="flex items-center gap-1"><BookOpen size={10} /> Topics</span>
                                  <button
                                    onClick={() => addTopic(pIdx, msIdx)}
                                    className="hover:text-foreground cursor-pointer"
                                  >
                                    + Add
                                  </button>
                                </div>
                                <div className="space-y-1">
                                  {ms.topics?.map((topic, tIdx) => (
                                    <div key={tIdx} className="flex items-center gap-1.5 group">
                                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-700 shrink-0" />
                                      <input
                                        type="text"
                                        value={topic.title}
                                        onChange={(e) => updateTopic(pIdx, msIdx, tIdx, { title: e.target.value })}
                                        placeholder="Topic Name"
                                        className="h-6 px-1.5 bg-transparent border border-transparent hover:border-border focus:border-border focus:bg-background rounded text-[11px] flex-1 focus:outline-none"
                                      />
                                      <button
                                        onClick={() => deleteTopic(pIdx, msIdx, tIdx)}
                                        className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-zinc-800 text-muted-foreground hover:text-red-400 rounded transition-all cursor-pointer"
                                      >
                                        <Trash2 size={10} />
                                      </button>
                                    </div>
                                  ))}
                                  {(!ms.topics || ms.topics.length === 0) && (
                                    <div className="text-[10px] text-zinc-600 italic py-1">No topics added.</div>
                                  )}
                                </div>
                              </div>

                              {/* Resources / Projects Column */}
                              <div className="space-y-4">
                                {/* Resources */}
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-muted-foreground uppercase border-b border-border/40 pb-1">
                                    <span className="flex items-center gap-1"><Link2 size={10} /> Resources</span>
                                    <button
                                      onClick={() => addResource(pIdx, msIdx)}
                                      className="hover:text-foreground cursor-pointer"
                                    >
                                      + Add
                                    </button>
                                  </div>
                                  <div className="space-y-1.5">
                                    {ms.resources?.map((res, rIdx) => (
                                      <div key={rIdx} className="flex flex-col gap-1 border border-border/40 bg-zinc-950/40 rounded p-1.5 group">
                                        <div className="flex items-center justify-between gap-2">
                                          <input
                                            type="text"
                                            value={res.title}
                                            onChange={(e) => updateResource(pIdx, msIdx, rIdx, { title: e.target.value })}
                                            placeholder="Resource Title"
                                            className="h-5 px-1 bg-transparent border-none text-[10px] font-semibold text-foreground focus:outline-none flex-1"
                                          />
                                          <button
                                            onClick={() => deleteResource(pIdx, msIdx, rIdx)}
                                            className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-zinc-800 text-muted-foreground hover:text-red-400 rounded transition-all cursor-pointer"
                                          >
                                            <Trash2 size={9} />
                                          </button>
                                        </div>
                                        <input
                                          type="text"
                                          value={res.url}
                                          onChange={(e) => updateResource(pIdx, msIdx, rIdx, { url: e.target.value })}
                                          placeholder="URL (https://...)"
                                          className="h-5 px-1 bg-transparent border-none text-[9px] font-mono text-zinc-500 focus:outline-none"
                                        />
                                      </div>
                                    ))}
                                    {(!ms.resources || ms.resources.length === 0) && (
                                      <div className="text-[10px] text-zinc-600 italic py-1">No resources added.</div>
                                    )}
                                  </div>
                                </div>

                                {/* Projects */}
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-muted-foreground uppercase border-b border-border/40 pb-1">
                                    <span className="flex items-center gap-1"><FolderCode size={10} /> Projects</span>
                                    <button
                                      onClick={() => addProject(pIdx, msIdx)}
                                      className="hover:text-foreground cursor-pointer"
                                    >
                                      + Add
                                    </button>
                                  </div>
                                  <div className="space-y-1.5">
                                    {ms.projects?.map((proj, pIdx2) => (
                                      <div key={pIdx2} className="flex flex-col gap-1 border border-border/40 bg-zinc-950/40 rounded p-1.5 group">
                                        <div className="flex items-center justify-between gap-2">
                                          <input
                                            type="text"
                                            value={proj.title}
                                            onChange={(e) => updateProject(pIdx, msIdx, pIdx2, { title: e.target.value })}
                                            placeholder="Project Title"
                                            className="h-5 px-1 bg-transparent border-none text-[10px] font-semibold text-foreground focus:outline-none flex-1"
                                          />
                                          <button
                                            onClick={() => deleteProject(pIdx, msIdx, pIdx2)}
                                            className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-zinc-800 text-muted-foreground hover:text-red-400 rounded transition-all cursor-pointer"
                                          >
                                            <Trash2 size={9} />
                                          </button>
                                        </div>
                                        <input
                                          type="text"
                                          value={proj.description || ""}
                                          onChange={(e) => updateProject(pIdx, msIdx, pIdx2, { description: e.target.value })}
                                          placeholder="Project description..."
                                          className="h-5 px-1 bg-transparent border-none text-[9px] text-zinc-500 focus:outline-none"
                                        />
                                      </div>
                                    ))}
                                    {(!ms.projects || ms.projects.length === 0) && (
                                      <div className="text-[10px] text-zinc-600 italic py-1">No projects added.</div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
