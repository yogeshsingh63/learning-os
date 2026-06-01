import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { roadmaps } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getRoadmapById } from "@/lib/db/queries/roadmaps";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const data = await getRoadmapById(id);
    if (!data) {
      return NextResponse.json({ error: "Roadmap not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Failed to fetch roadmap:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch roadmap" },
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
      .update(roadmaps)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(roadmaps.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "Roadmap not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error: any) {
    console.error("Failed to update roadmap:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update roadmap" },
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
      .delete(roadmaps)
      .where(eq(roadmaps.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Roadmap not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Roadmap deleted successfully" });
  } catch (error: any) {
    console.error("Failed to delete roadmap:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete roadmap" },
      { status: 500 }
    );
  }
}
