import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { roadmaps, tags } from "@/lib/db/schema";

export async function POST() {
  try {
    // Deleting all roadmaps. The database cascade deletes will wipe all phases, milestones, topics, resources, projects, sessions, notes, and progress logs!
    await db.delete(roadmaps);
    
    // Also wipe orphan tags
    await db.delete(tags);

    return NextResponse.json({ message: "Database reset successfully." });
  } catch (error: any) {
    console.error("Failed to reset database:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to reset database" },
      { status: 500 }
    );
  }
}
