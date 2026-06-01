import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { topics, milestones } from "@/lib/db/schema";

import { eq } from "drizzle-orm";
import { getTopicById } from "@/lib/db/queries/topics";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const topic = await getTopicById(id);

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    // Fetch sibling topics for sequential navigation
    const siblings = await db.query.topics.findMany({
      where: eq(topics.milestoneId, topic.milestoneId),
      orderBy: (t, { asc }) => [asc(t.createdAt)],
    });

    const currentIndex = siblings.findIndex((t) => t.id === id);
    const prevTopic = currentIndex > 0 ? siblings[currentIndex - 1] : null;
    const nextTopic = currentIndex < siblings.length - 1 ? siblings[currentIndex + 1] : null;

    // Fetch milestone details to show in sidebar
    const milestone = await db.query.milestones.findFirst({
      where: eq(milestones.id, topic.milestoneId),
      with: {
        phase: {
          with: {
            roadmap: true,
          },
        },
      },
    });

    return NextResponse.json({
      ...topic,
      prevTopic: prevTopic ? { id: prevTopic.id, title: prevTopic.title } : null,
      nextTopic: nextTopic ? { id: nextTopic.id, title: nextTopic.title } : null,
      milestone: milestone || null,
    });
  } catch (error: any) {
    console.error("Failed to fetch topic:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch topic" },
      { status: 500 }
    );
  }
}


export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const body = await req.json();

    const updated = await db
      .update(topics)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(topics.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error: any) {
    console.error("Failed to update topic:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update topic" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const deleted = await db
      .delete(topics)
      .where(eq(topics.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Topic deleted successfully" });
  } catch (error: any) {
    console.error("Failed to delete topic:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete topic" },
      { status: 500 }
    );
  }
}
