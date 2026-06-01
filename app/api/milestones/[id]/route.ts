import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { milestones } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const body = await req.json();

    const updated = await db
      .update(milestones)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(milestones.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error: any) {
    console.error("Failed to update milestone:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update milestone" },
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
      .delete(milestones)
      .where(eq(milestones.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Milestone deleted successfully" });
  } catch (error: any) {
    console.error("Failed to delete milestone:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete milestone" },
      { status: 500 }
    );
  }
}
