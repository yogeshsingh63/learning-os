import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resources } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";

export async function POST(req: NextRequest) {
  try {
    const { topicId, milestoneId, title, url, type } = await req.json();

    if (!title || !url) {
      return NextResponse.json({ error: "title and url are required" }, { status: 400 });
    }

    if (!topicId && !milestoneId) {
      return NextResponse.json(
        { error: "Either topicId or milestoneId must be provided" },
        { status: 400 }
      );
    }

    const newResource = await db
      .insert(resources)
      .values({
        id: createId(),
        topicId: topicId || null,
        milestoneId: milestoneId || null,
        title,
        url,
        type: type || "link",
        status: "not_started",
      })
      .returning();

    return NextResponse.json(newResource[0]);
  } catch (error: any) {
    console.error("Failed to create resource:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create resource" },
      { status: 500 }
    );
  }
}
