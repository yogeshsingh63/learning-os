import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Roadmap, ComposedRoadmap, ParsedRoadmap } from "@/lib/types";

export function useRoadmaps() {
  return useQuery<(Roadmap & { totalTopics: number; completedTopics: number; progress: number })[]>({
    queryKey: ["roadmaps"],
    queryFn: async () => {
      const res = await fetch("/api/roadmaps");
      if (!res.ok) throw new Error("Failed to fetch roadmaps");
      return res.json();
    },
  });
}

export function useRoadmap(id: string) {
  return useQuery<ComposedRoadmap>({
    queryKey: ["roadmaps", id],
    queryFn: async () => {
      const res = await fetch(`/api/roadmaps/${id}`);
      if (!res.ok) throw new Error("Failed to fetch roadmap details");
      return res.json();
    },
    enabled: !!id,
  });
}
