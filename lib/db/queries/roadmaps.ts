import { db } from "../index";
import { eq, sql } from "drizzle-orm";
import { roadmaps, phases, milestones, topics } from "../schema";
import { ComposedRoadmap } from "@/lib/types";

export async function getRoadmapsWithProgress() {
  const allRoadmaps = await db.query.roadmaps.findMany({
    orderBy: (roadmaps, { desc }) => [desc(roadmaps.updatedAt)],
  });

  const roadmapsWithProgress = await Promise.all(
    allRoadmaps.map(async (roadmap) => {
      // Get total topics and completed topics
      const topicStats = await db
        .select({
          total: sql<number>`count(${topics.id})::int`,
          completed: sql<number>`count(case when ${topics.status} = 'completed' then 1 end)::int`,
        })
        .from(topics)
        .innerJoin(milestones, eq(topics.milestoneId, milestones.id))
        .innerJoin(phases, eq(milestones.phaseId, phases.id))
        .where(eq(phases.roadmapId, roadmap.id));

      const stats = topicStats[0] || { total: 0, completed: 0 };
      const progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

      // Update roadmap status dynamically in the response
      let calculatedStatus = "not_started";
      if (stats.completed === stats.total && stats.total > 0) {
        calculatedStatus = "completed";
      } else if (stats.completed > 0) {
        calculatedStatus = "in_progress";
      }

      return {
        ...roadmap,
        totalTopics: stats.total,
        completedTopics: stats.completed,
        progress,
        status: calculatedStatus,
      };
    })
  );

  return roadmapsWithProgress;
}

export async function getRoadmapById(id: string): Promise<ComposedRoadmap | null> {
  const result = await db.query.roadmaps.findFirst({
    where: eq(roadmaps.id, id),
    with: {
      phases: {
        orderBy: (phases, { asc }) => [asc(phases.order)],
        with: {
          milestones: {
            orderBy: (milestones, { asc }) => [asc(milestones.order)],
            with: {
              topics: {
                orderBy: (topics, { asc }) => [asc(topics.createdAt)],
                with: {
                  resources: {
                    orderBy: (resources, { asc }) => [asc(resources.createdAt)],
                  },
                  notes: {
                    orderBy: (notes, { desc }) => [desc(notes.createdAt)],
                  },
                  studySessions: {
                    orderBy: (sessions, { desc }) => [desc(sessions.startedAt)],
                  },
                  progressHistory: {
                    orderBy: (history, { desc }) => [desc(history.changedAt)],
                  },
                },
              },
              projects: {
                orderBy: (projects, { asc }) => [asc(projects.createdAt)],
              },
              resources: {
                where: sql`topic_id IS NULL`, // milestone-level resources
                orderBy: (resources, { asc }) => [asc(resources.createdAt)],
              },
            },
          },
        },
      },
    },
  });

  return (result as unknown as ComposedRoadmap) || null;
}
