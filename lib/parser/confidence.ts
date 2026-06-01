import { ParsedRoadmap } from "../types";

export function calculateConfidence(roadmap: ParsedRoadmap): { score: number; warnings: string[] } {
  let score = 0;
  const warnings: string[] = [];

  // Title: +30
  if (roadmap.title && roadmap.title.trim().length > 0) {
    score += 30;
  } else {
    warnings.push("Roadmap title is missing or empty.");
  }

  if (roadmap.phases && roadmap.phases.length > 0) {
    // Phases: +20
    score += 20;

    let hasWeeks = false;
    let hasTopics = false;
    let hasResources = false;
    let hasProjects = false;

    for (const phase of roadmap.phases) {
      if (phase.milestones && phase.milestones.length > 0) {
        hasWeeks = true;
        for (const ms of phase.milestones) {
          if (ms.topics && ms.topics.length > 0) {
            hasTopics = true;
            for (const topic of ms.topics) {
              if (topic.resources && topic.resources.length > 0) {
                hasResources = true;
              }
            }
          }
          if (ms.resources && ms.resources.length > 0) {
            hasResources = true;
          }
          if (ms.projects && ms.projects.length > 0) {
            hasProjects = true;
          }
        }
      }
    }

    // Week numbers/milestone structure: +5
    if (hasWeeks) {
      score += 5;
    } else {
      warnings.push("No weeks or milestones found under phases.");
    }

    // Topics: +20
    if (hasTopics) {
      score += 20;
    } else {
      warnings.push("No topics found in the roadmap.");
    }

    // Resources: +15
    if (hasResources) {
      score += 15;
    } else {
      warnings.push("No learning resources (links, videos, documentation) found.");
    }

    // Projects: +10
    if (hasProjects) {
      score += 10;
    } else {
      warnings.push("No hands-on projects found.");
    }
  } else {
    warnings.push("No learning phases found.");
  }

  return {
    score,
    warnings,
  };
}
