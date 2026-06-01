import { db } from "../index";
import { eq } from "drizzle-orm";
import { topics } from "../schema";
import { ComposedTopic } from "@/lib/types";

export async function getTopicById(id: string): Promise<ComposedTopic | null> {
  const result = await db.query.topics.findFirst({
    where: eq(topics.id, id),
    with: {
      resources: {
        orderBy: (resources, { asc }) => [asc(resources.createdAt)],
      },
      notes: {
        orderBy: (notes, { desc }) => [desc(notes.createdAt)],
      },
      studySessions: {
        orderBy: (sessions, { desc }) => [desc(sessions.startedAt)],
      },
      progressHistory: {
        orderBy: (history, { desc }) => [desc(history.changedAt)],
      },
    },
  });

  return (result as unknown as ComposedTopic) || null;
}
