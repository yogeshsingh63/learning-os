import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { phases } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const body = await req.json();
    
    const updated = await db
      .update(phases)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(phases.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "Phase not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error: any) {
    console.error("Failed to update phase:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update phase" },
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
      .delete(phases)
      .where(eq(phases.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Phase not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Phase deleted successfully" });
  } catch (error: any) {
    console.error("Failed to delete phase:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete phase" },
      { status: 500 }
    );
  }
}
