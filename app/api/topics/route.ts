import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { topics, milestones, phases, roadmaps } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const allTopics = await db
      .select({
        id: topics.id,
        title: topics.title,
        status: topics.status,
        estimatedMinutes: topics.estimatedMinutes,
        actualMinutes: topics.actualMinutes,
        milestoneTitle: milestones.title,
        roadmapTitle: roadmaps.title,
        roadmapId: roadmaps.id,
      })
      .from(topics)
      .innerJoin(milestones, eq(topics.milestoneId, milestones.id))
      .innerJoin(phases, eq(milestones.phaseId, phases.id))
      .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
      .orderBy(desc(topics.createdAt));

    return NextResponse.json(allTopics);
  } catch (error: any) {
    console.error("Failed to fetch all topics:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch topics" },
      { status: 500 }
    );
  }
}


export async function POST(req: NextRequest) {
  try {
    const { milestoneId, title, description, estimatedMinutes } = await req.json();

    if (!milestoneId || !title) {
      return NextResponse.json({ error: "milestoneId and title are required" }, { status: 400 });
    }

    const newTopic = await db
      .insert(topics)
      .values({
        id: createId(),
        milestoneId,
        title,
        description: description || null,
        status: "not_started",
        estimatedMinutes: estimatedMinutes ?? 0,
        actualMinutes: 0,
      })
      .returning();

    return NextResponse.json(newTopic[0]);
  } catch (error: any) {
    console.error("Failed to create topic:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create topic" },
      { status: 500 }
    );
  }
}
