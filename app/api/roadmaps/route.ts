import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { roadmaps, phases, milestones, topics, resources, projects } from "@/lib/db/schema";
import { getRoadmapsWithProgress } from "@/lib/db/queries/roadmaps";
import { createId } from "@paralleldrive/cuid2";
import { ParsedRoadmap } from "@/lib/types";

export async function GET() {
  try {
    const data = await getRoadmapsWithProgress();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Failed to fetch roadmaps:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch roadmaps" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsedData = (await req.json()) as ParsedRoadmap;

    if (!parsedData.title) {
      return NextResponse.json({ error: "Roadmap title is required" }, { status: 400 });
    }

    const createdRoadmap = await db.transaction(async (tx) => {
      const roadmapId = createId();
      
      // 1. Insert Roadmap
      await tx.insert(roadmaps).values({
        id: roadmapId,
        title: parsedData.title,
        description: parsedData.description || null,
        emoji: parsedData.emoji || "🧭",
        tags: parsedData.tags || [],
        status: "not_started",
      });

      // 2. Insert Phases
      if (parsedData.phases && parsedData.phases.length > 0) {
        for (const phase of parsedData.phases) {
          const phaseId = createId();
          await tx.insert(phases).values({
            id: phaseId,
            roadmapId,
            title: phase.title,
            description: phase.description || null,
            order: phase.order,
            color: phase.color || "blue",
          });

          // 3. Insert Milestones/Weeks
          if (phase.milestones && phase.milestones.length > 0) {
            for (const ms of phase.milestones) {
              const milestoneId = createId();
              await tx.insert(milestones).values({
                id: milestoneId,
                phaseId,
                title: ms.title,
                weekNumber: ms.weekNumber || null,
                order: ms.order,
                status: "not_started",
              });

              // 4. Insert Topics
              if (ms.topics && ms.topics.length > 0) {
                for (const topic of ms.topics) {
                  const topicId = createId();
                  await tx.insert(topics).values({
                    id: topicId,
                    milestoneId,
                    title: topic.title,
                    description: topic.description || null,
                    status: "not_started",
                    estimatedMinutes: topic.estimatedMinutes || 0,
                  });

                  // 5. Insert Topic-level Resources (if any)
                  if (topic.resources && topic.resources.length > 0) {
                    for (const res of topic.resources) {
                      await tx.insert(resources).values({
                        id: createId(),
                        topicId,
                        title: res.title,
                        url: res.url,
                        type: res.type || "link",
                        status: "not_started",
                      });
                    }
                  }
                }
              }

              // 6. Insert Milestone-level Resources (if any)
              if (ms.resources && ms.resources.length > 0) {
                for (const res of ms.resources) {
                  await tx.insert(resources).values({
                    id: createId(),
                    milestoneId,
                    title: res.title,
                    url: res.url,
                    type: res.type || "link",
                    status: "not_started",
                  });
                }
              }

              // 7. Insert Projects (if any)
              if (ms.projects && ms.projects.length > 0) {
                for (const proj of ms.projects) {
                  await tx.insert(projects).values({
                    id: createId(),
                    milestoneId,
                    title: proj.title,
                    description: proj.description || null,
                    techStack: proj.techStack || [],
                    status: "not_started",
                  });
                }
              }
            }
          }
        }
      }

      return { id: roadmapId };
    });

    return NextResponse.json(createdRoadmap);
  } catch (error: any) {
    console.error("Failed to import roadmap:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to import roadmap" },
      { status: 500 }
    );
  }
}
