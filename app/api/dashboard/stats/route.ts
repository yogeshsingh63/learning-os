import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { roadmaps, phases, milestones, topics, notes } from "@/lib/db/schema";
import { getOverviewStats, getWeeklyStudyStats } from "@/lib/db/queries/sessions";
import { eq, ne, desc, asc, sql } from "drizzle-orm";

export async function GET() {
  try {
    // 1. Get core overview stats & weekly chart stats
    const stats = await getOverviewStats();
    const weeklyStats = await getWeeklyStudyStats();

    // 2. Determine "Continue Learning" topic
    // Find the most recently active/updated roadmap
    const activeRoadmap = await db.query.roadmaps.findFirst({
      orderBy: (roadmaps, { desc }) => [desc(roadmaps.updatedAt)],
    });

    let continueLearning = null;
    if (activeRoadmap) {
      // Find the first topic in this roadmap that is not completed
      // Preferably one that is 'in_progress', otherwise 'not_started'
      const allRoadmapTopics = await db
        .select({
          id: topics.id,
          title: topics.title,
          status: topics.status,
          estimatedMinutes: topics.estimatedMinutes,
          milestoneTitle: milestones.title,
          milestoneWeek: milestones.weekNumber,
          phaseTitle: phases.title,
          roadmapTitle: roadmaps.title,
          roadmapId: roadmaps.id,
          roadmapEmoji: roadmaps.emoji,
        })
        .from(topics)
        .innerJoin(milestones, eq(topics.milestoneId, milestones.id))
        .innerJoin(phases, eq(milestones.phaseId, phases.id))
        .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
        .where(eq(roadmaps.id, activeRoadmap.id))
        .orderBy(
          asc(phases.order),
          asc(milestones.order),
          // prioritize in_progress over not_started
          sql`case when ${topics.status} = 'in_progress' then 0 else 1 end`,
          asc(topics.createdAt)
        );

      const incomplete = allRoadmapTopics.find((t) => t.status !== "completed");
      if (incomplete) {
        continueLearning = incomplete;
      }
    }

    // 3. Get next 5 upcoming topics across all roadmaps
    const upcomingTopics = await db
      .select({
        id: topics.id,
        title: topics.title,
        status: topics.status,
        milestoneTitle: milestones.title,
        roadmapTitle: roadmaps.title,
        roadmapId: roadmaps.id,
      })
      .from(topics)
      .innerJoin(milestones, eq(topics.milestoneId, milestones.id))
      .innerJoin(phases, eq(milestones.phaseId, phases.id))
      .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
      .where(ne(topics.status, "completed"))
      .orderBy(
        desc(roadmaps.updatedAt),
        asc(phases.order),
        asc(milestones.order),
        asc(topics.createdAt)
      )
      .limit(5);

    // 4. Get 5 most recent notes
    const recentNotes = await db
      .select({
        id: notes.id,
        content: notes.content,
        createdAt: notes.createdAt,
        topicId: notes.topicId,
        topicTitle: topics.title,
        roadmapId: phases.roadmapId,
        roadmapTitle: roadmaps.title,
      })
      .from(notes)
      .innerJoin(topics, eq(notes.topicId, topics.id))
      .innerJoin(milestones, eq(topics.milestoneId, milestones.id))
      .innerJoin(phases, eq(milestones.phaseId, phases.id))
      .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
      .orderBy(desc(notes.createdAt))
      .limit(5);

    return NextResponse.json({
      stats,
      weeklyStats,
      continueLearning,
      upcomingTopics,
      recentNotes,
    });
  } catch (error: any) {
    console.error("Dashboard stats aggregation error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load dashboard stats" },
      { status: 500 }
    );
  }
}
