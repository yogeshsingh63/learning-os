import { InferSelectModel, InferInsertModel } from "drizzle-orm";
import * as schema from "./db/schema";

// ----------------------------------------------------
// Parsed Types (Structures output by the file parsers)
// ----------------------------------------------------

export interface ParsedResource {
  title: string;
  url: string;
  type: string; // link, video, article, book, documentation
  status?: string;
}

export interface ParsedProject {
  title: string;
  description?: string;
  techStack?: string[];
  status?: string;
}

export interface ParsedTopic {
  title: string;
  description?: string;
  estimatedMinutes?: number;
  resources?: ParsedResource[];
}

export interface ParsedMilestone {
  title: string;
  weekNumber?: string; // e.g. "Week 01", "Capstone"
  order: number;
  description?: string;
  topics?: ParsedTopic[];
  projects?: ParsedProject[];
  resources?: ParsedResource[];
}

export interface ParsedPhase {
  title: string;
  description?: string;
  order: number;
  color?: string; // e.g. blue, green, amber, red, etc.
  milestones: ParsedMilestone[];
}

export interface ParsedRoadmap {
  title: string;
  description?: string;
  emoji?: string;
  tags?: string[];
  phases: ParsedPhase[];
  confidence?: number;
  warnings?: string[];
}

// ----------------------------------------------------
// Database Types (Inferred from Drizzle schema)
// ----------------------------------------------------

export type Roadmap = InferSelectModel<typeof schema.roadmaps>;
export type NewRoadmap = InferInsertModel<typeof schema.roadmaps>;

export type Phase = InferSelectModel<typeof schema.phases>;
export type NewPhase = InferInsertModel<typeof schema.phases>;

export type Milestone = InferSelectModel<typeof schema.milestones>;
export type NewMilestone = InferInsertModel<typeof schema.milestones>;

export type Topic = InferSelectModel<typeof schema.topics>;
export type NewTopic = InferInsertModel<typeof schema.topics>;

export type Resource = InferSelectModel<typeof schema.resources>;
export type NewResource = InferInsertModel<typeof schema.resources>;

export type Project = InferSelectModel<typeof schema.projects>;
export type NewProject = InferInsertModel<typeof schema.projects>;

export type Note = InferSelectModel<typeof schema.notes>;
export type NewNote = InferInsertModel<typeof schema.notes>;

export type StudySession = InferSelectModel<typeof schema.studySessions>;
export type NewStudySession = InferInsertModel<typeof schema.studySessions>;

export type ProgressHistory = InferSelectModel<typeof schema.progressHistory>;
export type NewProgressHistory = InferInsertModel<typeof schema.progressHistory>;

export type Tag = InferSelectModel<typeof schema.tags>;
export type NewTag = InferInsertModel<typeof schema.tags>;

// ----------------------------------------------------
// UI Specific / Composed Types
// ----------------------------------------------------

export type RoadmapStatus = "not_started" | "in_progress" | "completed";
export type TopicStatus = "not_started" | "in_progress" | "completed";
export type ResourceStatus = "not_started" | "completed";
export type ProjectStatus = "not_started" | "in_progress" | "completed";

export interface ComposedTopic extends Topic {
  resources: Resource[];
  notes: Note[];
  studySessions: StudySession[];
  progressHistory: ProgressHistory[];
}

export interface ComposedMilestone extends Milestone {
  topics: ComposedTopic[];
  projects: Project[];
  resources: Resource[];
}

export interface ComposedPhase extends Phase {
  milestones: ComposedMilestone[];
}

export interface ComposedRoadmap extends Roadmap {
  phases: ComposedPhase[];
}

export interface OverviewStats {
  totalRoadmaps: number;
  completedTopics: number;
  totalTopics: number;
  hoursThisWeek: number;
  currentStreak: number;
}
