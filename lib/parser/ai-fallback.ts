import { OpenAI } from "openai";
import { ParsedRoadmap } from "../types";
import { calculateConfidence } from "./confidence";

export async function parseWithAI(content: string, fileName: string): Promise<ParsedRoadmap | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.log("Skipping AI parsing because OPENAI_API_KEY is not configured.");
    return null;
  }

  try {
    const openai = new OpenAI({ apiKey });

    const prompt = `You are a specialist parser. Your task is to extract a learning roadmap from the file named "${fileName}".
Convert the structure into a single JSON object conforming strictly to this TypeScript schema:

interface ParsedResource {
  title: string;
  url: string;
  type: string; // link, video, article, book, documentation
}

interface ParsedProject {
  title: string;
  description?: string;
  techStack?: string[];
}

interface ParsedTopic {
  title: string;
  description?: string;
  estimatedMinutes?: number;
}

interface ParsedMilestone {
  title: string;
  weekNumber?: string; // e.g. "Week 01"
  order: number;
  description?: string;
  topics: ParsedTopic[];
  projects: ParsedProject[];
  resources: ParsedResource[];
}

interface ParsedPhase {
  title: string;
  description?: string;
  order: number;
  color?: string; // blue, indigo, purple, amber, emerald, rose, zinc
  milestones: ParsedMilestone[];
}

interface ParsedRoadmap {
  title: string;
  description?: string;
  emoji?: string;
  tags?: string[];
  phases: ParsedPhase[];
}

Respond ONLY with valid JSON. Do not include markdown code block formatting. Ensure all links are extracted correctly.
Here is the file content:
---
${content.substring(0, 40000)}
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You parse raw web page content and text into structured roadmap JSON." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const resultText = response.choices[0]?.message?.content;
    if (!resultText) return null;

    const parsed = JSON.parse(resultText) as ParsedRoadmap;
    
    // Add confidence scoring
    const confidenceMetrics = calculateConfidence(parsed);
    parsed.confidence = confidenceMetrics.score;
    parsed.warnings = confidenceMetrics.warnings;

    return parsed;
  } catch (error) {
    console.error("AI Fallback parser error:", error);
    return null;
  }
}
