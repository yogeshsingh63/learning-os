import { useQuery } from "@tanstack/react-query";
import { ComposedTopic } from "@/lib/types";

export function useTopic(id: string) {
  return useQuery<ComposedTopic>({
    queryKey: ["topics", id],
    queryFn: async () => {
      const res = await fetch(`/api/topics/${id}`);
      if (!res.ok) throw new Error("Failed to fetch topic details");
      return res.json();
    },
    enabled: !!id,
  });
}
