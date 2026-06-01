import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { phases } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";

export async function POST(req: NextRequest) {
  try {
    const { roadmapId, title, description, order, color } = await req.json();

    if (!roadmapId || !title) {
      return NextResponse.json({ error: "roadmapId and title are required" }, { status: 400 });
    }

    const newPhase = await db
      .insert(phases)
      .values({
        id: createId(),
        roadmapId,
        title,
        description: description || null,
        order: order ?? 1,
        color: color || "blue",
      })
      .returning();

    return NextResponse.json(newPhase[0]);
  } catch (error: any) {
    console.error("Failed to create phase:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create phase" },
      { status: 500 }
    );
  }
}
