import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { milestones } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";

export async function POST(req: NextRequest) {
  try {
    const { phaseId, title, weekNumber, order } = await req.json();

    if (!phaseId || !title) {
      return NextResponse.json({ error: "phaseId and title are required" }, { status: 400 });
    }

    const newMilestone = await db
      .insert(milestones)
      .values({
        id: createId(),
        phaseId,
        title,
        weekNumber: weekNumber || null,
        order: order ?? 1,
        status: "not_started",
      })
      .returning();

    return NextResponse.json(newMilestone[0]);
  } catch (error: any) {
    console.error("Failed to create milestone:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create milestone" },
      { status: 500 }
    );
  }
}
