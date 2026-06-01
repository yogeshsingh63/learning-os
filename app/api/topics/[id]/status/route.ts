import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { topics, progressHistory } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const { status } = await req.json();

    if (!status) {
      return NextResponse.json({ error: "status is required" }, { status: 400 });
    }

    const result = await db.transaction(async (tx) => {
      // 1. Get the current status
      const existing = await tx.query.topics.findFirst({
        where: eq(topics.id, id),
        columns: { status: true },
      });

      if (!existing) {
        throw new Error("Topic not found");
      }

      const fromStatus = existing.status;
      const toStatus = status;

      if (fromStatus === toStatus) {
        return { status: fromStatus }; // no change
      }

      // 2. Update status
      const updated = await tx
        .update(topics)
        .set({
          status: toStatus,
          updatedAt: new Date(),
        })
        .where(eq(topics.id, id))
        .returning();

      // 3. Log progress history
      await tx.insert(progressHistory).values({
        id: createId(),
        topicId: id,
        fromStatus,
        toStatus,
      });

      return updated[0];
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Failed to update topic status:", error);
    if (error.message === "Topic not found") {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: error?.message || "Failed to update topic status" },
      { status: 500 }
    );
  }
}
