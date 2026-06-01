import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notes } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const data = await db.query.notes.findMany({
      where: eq(notes.topicId, id),
      orderBy: [desc(notes.createdAt)],
    });
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Failed to fetch notes:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch notes" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const { content } = await req.json();

    if (!content) {
      return NextResponse.json({ error: "content is required" }, { status: 400 });
    }

    const newNote = await db
      .insert(notes)
      .values({
        id: createId(),
        topicId: id,
        content,
      })
      .returning();

    return NextResponse.json(newNote[0]);
  } catch (error: any) {
    console.error("Failed to create note:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create note" },
      { status: 500 }
    );
  }
}
