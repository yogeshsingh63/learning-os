import { z } from "zod";
import { ParsedRoadmap } from "../types";
import { calculateConfidence } from "./confidence";

const resourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  type: z.string().default("link"),
  status: z.string().optional(),
});

const projectSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  techStack: z.array(z.string()).optional(),
  status: z.string().optional(),
});

const topicSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  estimatedMinutes: z.number().optional(),
});

const milestoneSchema = z.object({
  title: z.string(),
  weekNumber: z.string().optional(),
  order: z.number(),
  description: z.string().optional(),
  topics: z.array(topicSchema).default([]),
  projects: z.array(projectSchema).default([]),
  resources: z.array(resourceSchema).default([]),
});

const phaseSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  order: z.number(),
  color: z.string().optional(),
  milestones: z.array(milestoneSchema).default([]),
});

const roadmapSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  emoji: z.string().optional(),
  tags: z.array(z.string()).optional(),
  phases: z.array(phaseSchema).default([]),
});

export function parseJSON(jsonContent: string): ParsedRoadmap {
  try {
    const rawData = typeof jsonContent === "string" ? JSON.parse(jsonContent) : jsonContent;
    const validated = roadmapSchema.parse(rawData) as ParsedRoadmap;
    
    const confidenceMetrics = calculateConfidence(validated);
    validated.confidence = confidenceMetrics.score;
    validated.warnings = confidenceMetrics.warnings;
    
    return validated;
  } catch (error: any) {
    throw new Error(`JSON Schema validation failed: ${error?.message || error}`);
  }
}
