import { ParsedRoadmap, ParsedPhase, ParsedMilestone, ParsedTopic, ParsedResource, ParsedProject } from "../types";
import { calculateConfidence } from "./confidence";

function inferResourceType(url: string, title: string): string {
  const lowerUrl = url.toLowerCase();
  const lowerTitle = title.toLowerCase();
  
  if (lowerUrl.includes("youtube.com") || lowerUrl.includes("youtu.be") || lowerTitle.includes("video")) {
    return "video";
  }
  if (lowerUrl.includes("github.com") || lowerUrl.includes("docs") || lowerTitle.includes("documentation")) {
    return "documentation";
  }
  if (lowerTitle.includes("book") || lowerTitle.includes("📖") || lowerUrl.includes("pdf")) {
    return "book";
  }
  return "link";
}

export function parseMarkdown(mdContent: string): ParsedRoadmap {
  const lines = mdContent.split(/\r?\n/);
  let title = "Imported Markdown Roadmap";
  let description = "";
  const phases: ParsedPhase[] = [];
  let currentPhase: ParsedPhase | null = null;
  let currentMilestone: ParsedMilestone | null = null;
  let phaseOrder = 0;
  let milestoneOrder = 0;

  let readingDescription = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // H1: Title
    if (line.startsWith("# ")) {
      title = line.substring(2).trim();
      readingDescription = true;
    } 
    // H2: Phase
    else if (line.startsWith("## ")) {
      readingDescription = false;
      phaseOrder++;
      currentPhase = {
        title: line.substring(3).trim(),
        order: phaseOrder,
        color: "blue",
        milestones: [],
      };
      phases.push(currentPhase);
      currentMilestone = null;
    } 
    // H3: Milestone / Week
    else if (line.startsWith("### ")) {
      readingDescription = false;
      if (!currentPhase) {
        phaseOrder++;
        currentPhase = {
          title: "General Phase",
          order: phaseOrder,
          color: "blue",
          milestones: [],
        };
        phases.push(currentPhase);
      }
      milestoneOrder++;
      
      let milestoneTitle = line.substring(4).trim();
      let weekNumber = "";
      
      // Parse week numbers e.g., "Week 01: Basics" or "WEEK 2 - Advanced"
      const weekMatch = milestoneTitle.match(/^(week\s+\d+|week\s+\w+):?\s*(.*)$/i);
      if (weekMatch) {
        weekNumber = weekMatch[1].trim();
        milestoneTitle = weekMatch[2].trim() || weekNumber;
      }

      currentMilestone = {
        title: milestoneTitle,
        weekNumber: weekNumber || undefined,
        order: milestoneOrder,
        topics: [],
        resources: [],
        projects: [],
      };
      currentPhase.milestones.push(currentMilestone);
    } 
    // Bullets: Topics, Resources, Projects
    else if (line.startsWith("- ") || line.startsWith("* ") || /^\d+\.\s/.test(line)) {
      readingDescription = false;
      if (!currentMilestone) continue;

      const content = line.replace(/^([-*\d+.]\s+)/, "").trim();

      // Check if item is a Markdown link [title](url)
      const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/;
      const linkMatch = content.match(linkRegex);

      // Check if item is a Project declaration
      const isProject = content.toLowerCase().startsWith("**project") || content.toLowerCase().startsWith("project:");

      if (linkMatch) {
        const linkText = linkMatch[1].trim();
        const url = linkMatch[2].trim();
        currentMilestone.resources?.push({
          title: linkText,
          url,
          type: inferResourceType(url, linkText),
        });
      } else if (isProject) {
        // Strip project prefix e.g., "**Project 1: System Info**" -> "System Info"
        const cleanProj = content.replace(/^\**project\s*\d*:?\s*\**/i, "").trim();
        currentMilestone.projects?.push({
          title: cleanProj || "Hands-on Project",
          description: "",
        });
      } else {
        currentMilestone.topics?.push({
          title: content,
        });
      }
    } 
    // Paragraph content
    else {
      if (readingDescription) {
        description += (description ? "\n" : "") + line;
      } else if (currentMilestone) {
        // Concatenate text as milestone description
        currentMilestone.description = (currentMilestone.description ? currentMilestone.description + "\n" : "") + line;
      }
    }
  }

  const roadmap: ParsedRoadmap = {
    title,
    description: description || undefined,
    phases,
  };

  const confidenceMetrics = calculateConfidence(roadmap);
  roadmap.confidence = confidenceMetrics.score;
  roadmap.warnings = confidenceMetrics.warnings;

  return roadmap;
}
