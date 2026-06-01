import { pgTable, text, integer, timestamp, varchar, primaryKey, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 1. Roadmaps
export const roadmaps = pgTable("roadmaps", {
  id: varchar("id", { length: 128 }).primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  emoji: text("emoji"),
  tags: jsonb("tags").$type<string[]>(), // dynamic array of tag strings directly on the roadmap for ease of use
  status: text("status").notNull().default("not_started"), // not_started, in_progress, completed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const roadmapsRelations = relations(roadmaps, ({ many }) => ({
  phases: many(phases),
}));

// 2. Phases
export const phases = pgTable("phases", {
  id: varchar("id", { length: 128 }).primaryKey(),
  roadmapId: varchar("roadmap_id", { length: 128 })
    .notNull()
    .references(() => roadmaps.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  order: integer("order").notNull(),
  color: text("color"), // e.g. blue, green, amber, red
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const phasesRelations = relations(phases, ({ one, many }) => ({
  roadmap: one(roadmaps, {
    fields: [phases.roadmapId],
    references: [roadmaps.id],
  }),
  milestones: many(milestones),
}));

// 3. Milestones (Weeks/Units)
export const milestones = pgTable("milestones", {
  id: varchar("id", { length: 128 }).primaryKey(),
  phaseId: varchar("phase_id", { length: 128 })
    .notNull()
    .references(() => phases.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  weekNumber: text("week_number"), // e.g. "Week 01", "Capstone"

  order: integer("order").notNull(),
  status: text("status").notNull().default("not_started"), // not_started, in_progress, completed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const milestonesRelations = relations(milestones, ({ one, many }) => ({
  phase: one(phases, {
    fields: [milestones.phaseId],
    references: [phases.id],
  }),
  topics: many(topics),
  projects: many(projects),
  resources: many(resources),
}));

// 4. Topics
export const topics = pgTable("topics", {
  id: varchar("id", { length: 128 }).primaryKey(),
  milestoneId: varchar("milestone_id", { length: 128 })
    .notNull()
    .references(() => milestones.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("not_started"), // not_started, in_progress, completed
  estimatedMinutes: integer("estimated_minutes").notNull().default(0),
  actualMinutes: integer("actual_minutes").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const topicsRelations = relations(topics, ({ one, many }) => ({
  milestone: one(milestones, {
    fields: [topics.milestoneId],
    references: [milestones.id],
  }),
  resources: many(resources),
  notes: many(notes),
  studySessions: many(studySessions),
  progressHistory: many(progressHistory),
  topicTags: many(topicTags),
}));

// 5. Resources
export const resources = pgTable("resources", {
  id: varchar("id", { length: 128 }).primaryKey(),
  topicId: varchar("topic_id", { length: 128 }).references(() => topics.id, { onDelete: "cascade" }),
  milestoneId: varchar("milestone_id", { length: 128 }).references(() => milestones.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  url: text("url").notNull(),
  type: text("type").notNull().default("link"), // link, video, article, book, documentation
  status: text("status").notNull().default("not_started"), // not_started, completed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const resourcesRelations = relations(resources, ({ one }) => ({
  topic: one(topics, {
    fields: [resources.topicId],
    references: [topics.id],
  }),
  milestone: one(milestones, {
    fields: [resources.milestoneId],
    references: [milestones.id],
  }),
}));

// 6. Projects
export const projects = pgTable("projects", {
  id: varchar("id", { length: 128 }).primaryKey(),
  milestoneId: varchar("milestone_id", { length: 128 })
    .notNull()
    .references(() => milestones.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  techStack: jsonb("tech_stack").$type<string[]>(), // array of strings for technologies
  status: text("status").notNull().default("not_started"), // not_started, in_progress, completed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectsRelations = relations(projects, ({ one }) => ({
  milestone: one(milestones, {
    fields: [projects.milestoneId],
    references: [milestones.id],
  }),
}));

// 7. Notes
export const notes = pgTable("notes", {
  id: varchar("id", { length: 128 }).primaryKey(),
  topicId: varchar("topic_id", { length: 128 })
    .notNull()
    .references(() => topics.id, { onDelete: "cascade" }),
  content: text("content").notNull(), // Markdown content
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notesRelations = relations(notes, ({ one }) => ({
  topic: one(topics, {
    fields: [notes.topicId],
    references: [topics.id],
  }),
}));

// 8. Study Sessions
export const studySessions = pgTable("study_sessions", {
  id: varchar("id", { length: 128 }).primaryKey(),
  topicId: varchar("topic_id", { length: 128 })
    .notNull()
    .references(() => topics.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  durationMinutes: integer("duration_minutes").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studySessionsRelations = relations(studySessions, ({ one }) => ({
  topic: one(topics, {
    fields: [studySessions.topicId],
    references: [topics.id],
  }),
}));

// 9. Progress History
export const progressHistory = pgTable("progress_history", {
  id: varchar("id", { length: 128 }).primaryKey(),
  topicId: varchar("topic_id", { length: 128 })
    .notNull()
    .references(() => topics.id, { onDelete: "cascade" }),
  fromStatus: text("from_status").notNull(),
  toStatus: text("to_status").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const progressHistoryRelations = relations(progressHistory, ({ one }) => ({
  topic: one(topics, {
    fields: [progressHistory.topicId],
    references: [topics.id],
  }),
}));

// 10. Tags
export const tags = pgTable("tags", {
  id: varchar("id", { length: 128 }).primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tagsRelations = relations(tags, ({ many }) => ({
  topicTags: many(topicTags),
}));

// 11. Topic Tags (Many-to-Many Join Table)
export const topicTags = pgTable(
  "topic_tags",
  {
    topicId: varchar("topic_id", { length: 128 })
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    tagId: varchar("tag_id", { length: 128 })
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.topicId, table.tagId] }),
  })
);

export const topicTagsRelations = relations(topicTags, ({ one }) => ({
  topic: one(topics, {
    fields: [topicTags.topicId],
    references: [topics.id],
  }),
  tag: one(tags, {
    fields: [topicTags.tagId],
    references: [tags.id],
  }),
}));
