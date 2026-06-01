import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resources } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const body = await req.json();

    const updated = await db
      .update(resources)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(resources.id, id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error: any) {
    console.error("Failed to update resource:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update resource" },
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
      .delete(resources)
      .where(eq(resources.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Resource deleted successfully" });
  } catch (error: any) {
    console.error("Failed to delete resource:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete resource" },
      { status: 500 }
    );
  }
}
