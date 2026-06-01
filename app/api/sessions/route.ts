import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { studySessions, topics, progressHistory, milestones, phases, roadmaps } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

export async function GET() {
  try {
    const allSessions = await db
      .select({
        id: studySessions.id,
        startedAt: studySessions.startedAt,
        durationMinutes: studySessions.durationMinutes,
        topicId: topics.id,
        topicTitle: topics.title,
        roadmapId: roadmaps.id,
        roadmapTitle: roadmaps.title,
      })
      .from(studySessions)
      .innerJoin(topics, eq(studySessions.topicId, topics.id))
      .innerJoin(milestones, eq(topics.milestoneId, milestones.id))
      .innerJoin(phases, eq(milestones.phaseId, phases.id))
      .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
      .orderBy(desc(studySessions.startedAt));

    return NextResponse.json(allSessions);
  } catch (error: any) {
    console.error("Failed to fetch sessions:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch sessions" },
      { status: 500 }
    );
  }
}


export async function POST(req: NextRequest) {
  try {
    const { topicId, startedAt, endedAt, durationMinutes, markComplete } = await req.json();

    if (!topicId || !startedAt || !endedAt || durationMinutes === undefined) {
      return NextResponse.json(
        { error: "topicId, startedAt, endedAt, and durationMinutes are required" },
        { status: 400 }
      );
    }

    const result = await db.transaction(async (tx) => {
      // 1. Insert study session
      const session = await tx
        .insert(studySessions)
        .values({
          id: createId(),
          topicId,
          startedAt: new Date(startedAt),
          endedAt: new Date(endedAt),
          durationMinutes,
        })
        .returning();

      // 2. Fetch topic to update actualMinutes
      const topicObj = await tx.query.topics.findFirst({
        where: eq(topics.id, topicId),
      });

      if (topicObj) {
        const currentActual = topicObj.actualMinutes || 0;
        const newActual = currentActual + durationMinutes;

        const updateFields: any = {
          actualMinutes: newActual,
          updatedAt: new Date(),
        };

        if (markComplete) {
          updateFields.status = "completed";

          // Log progress history if topic status changes
          if (topicObj.status !== "completed") {
            await tx.insert(progressHistory).values({
              id: createId(),
              topicId,
              fromStatus: topicObj.status,
              toStatus: "completed",
            });
          }
        }

        await tx.update(topics).set(updateFields).where(eq(topics.id, topicId));
      }

      return session[0];
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Failed to save study session:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to save study session" },
      { status: 500 }
    );
  }
}
