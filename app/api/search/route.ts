import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { roadmaps, topics, projects, milestones, phases } from "@/lib/db/schema";
import { ilike, eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");

    if (!query || query.trim() === "") {
      return NextResponse.json([]);
    }

    const likeQuery = `%${query}%`;

    // 1. Search Roadmaps
    const matchedRoadmaps = await db
      .select({
        id: roadmaps.id,
        title: roadmaps.title,
      })
      .from(roadmaps)
      .where(ilike(roadmaps.title, likeQuery))
      .limit(5);

    // 2. Search Topics
    const matchedTopics = await db
      .select({
        id: topics.id,
        title: topics.title,
        roadmapTitle: roadmaps.title,
      })
      .from(topics)
      .innerJoin(milestones, eq(topics.milestoneId, milestones.id))
      .innerJoin(phases, eq(milestones.phaseId, phases.id))
      .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
      .where(ilike(topics.title, likeQuery))
      .limit(10);

    // 3. Search Projects
    const matchedProjects = await db
      .select({
        id: projects.id,
        title: projects.title,
        roadmapId: phases.roadmapId,
        roadmapTitle: roadmaps.title,
      })
      .from(projects)
      .innerJoin(milestones, eq(projects.milestoneId, milestones.id))
      .innerJoin(phases, eq(milestones.phaseId, phases.id))
      .innerJoin(roadmaps, eq(phases.roadmapId, roadmaps.id))
      .where(ilike(projects.title, likeQuery))
      .limit(5);

    // Format results
    const results = [
      ...matchedRoadmaps.map((r) => ({
        id: r.id,
        type: "roadmap",
        title: r.title,
        subtitle: "Roadmap",
        url: `/roadmaps/${r.id}`,
      })),
      ...matchedTopics.map((t) => ({
        id: t.id,
        type: "topic",
        title: t.title,
        subtitle: `Topic • ${t.roadmapTitle}`,
        url: `/topics/${t.id}`,
      })),
      ...matchedProjects.map((p) => ({
        id: p.id,
        type: "project",
        title: p.title,
        subtitle: `Project • ${p.roadmapTitle}`,
        url: `/roadmaps/${p.roadmapId}?tab=projects`,
      })),
    ];

    return NextResponse.json(results);
  } catch (error: any) {
    console.error("Search API failed:", error);
    return NextResponse.json(
      { error: error?.message || "Search failed" },
      { status: 500 }
    );
  }
}
