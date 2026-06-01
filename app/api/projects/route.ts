import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { projects, milestones, phases, roadmaps } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const allProjects = await db
      .select({
        id: projects.id,
        title: projects.title,
        description: projects.description,
        techStack: projects.techStack,
        status: projects.status,
        milestoneTitle: milestones.title,
        roadmapTitle: roadmaps.title,
        roadmapId: roadmaps.id,
      })
      .from(projects)
      .innerJoin(milestones, eq(projects.milestoneId, milestones.id))
      .innerJoin(phases, eq(milestones.phaseId, phases.id))
      .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
      .orderBy(desc(projects.createdAt));

    return NextResponse.json(allProjects);
  } catch (error: any) {
    console.error("Failed to fetch all projects:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch projects" },
      { status: 500 }
    );
  }
}


export async function POST(req: NextRequest) {
  try {
    const { milestoneId, title, description, techStack } = await req.json();

    if (!milestoneId || !title) {
      return NextResponse.json({ error: "milestoneId and title are required" }, { status: 400 });
    }

    const newProject = await db
      .insert(projects)
      .values({
        id: createId(),
        milestoneId,
        title,
        description: description || null,
        techStack: techStack || [],
        status: "not_started",
      })
      .returning();

    return NextResponse.json(newProject[0]);
  } catch (error: any) {
    console.error("Failed to create project:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create project" },
      { status: 500 }
    );
  }
}
