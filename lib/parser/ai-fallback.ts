import { OpenAI } from "openai";
import { ParsedRoadmap } from "../types";
import { calculateConfidence } from "./confidence";

// Free models to try in order if the primary model is rate-limited
const FALLBACK_MODELS = [
  "openai/gpt-oss-20b:free",
  "openai/gpt-oss-120b:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "poolside/laguna-xs.2:free",
  "google/gemma-4-31b-it:free",
  "liquid/lfm-2.5-1.2b-instruct:free",
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callWithRetry(
  openai: OpenAI,
  model: string,
  messages: { role: "system" | "user"; content: string }[],
  maxRetries = 2
): Promise<string | null> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await openai.chat.completions.create({
        model,
        messages,
        response_format: { type: "json_object" },
        temperature: 0.1,
      });
      return response.choices[0]?.message?.content || null;
    } catch (e: any) {
      const status = e?.status;

      // If response_format is unsupported, retry without it
      if (status === 400 || (e?.message && e.message.includes("response_format"))) {
        try {
          const response = await openai.chat.completions.create({
            model,
            messages,
            temperature: 0.1,
          });
          return response.choices[0]?.message?.content || null;
        } catch (retryErr: any) {
          if (retryErr?.status === 429 && attempt < maxRetries) {
            const delay = (attempt + 1) * 5000;
            console.warn(`Rate limited on ${model}, waiting ${delay / 1000}s before retry...`);
            await sleep(delay);
            continue;
          }
          throw retryErr;
        }
      }

      // Rate limit — wait and retry
      if (status === 429 && attempt < maxRetries) {
        const delay = (attempt + 1) * 5000;
        console.warn(`Rate limited on ${model}, waiting ${delay / 1000}s before retry...`);
        await sleep(delay);
        continue;
      }

      throw e;
    }
  }
  return null;
}

export async function parseWithAI(content: string, fileName: string): Promise<ParsedRoadmap | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.log("Skipping AI parsing because OPENAI_API_KEY is not configured.");
    return null;
  }

  try {
    const baseURL = process.env.OPENAI_API_BASE || undefined;
    const primaryModel = process.env.OPENAI_API_MODEL || "gpt-4o-mini";

    const openai = new OpenAI({
      apiKey,
      baseURL,
      timeout: 90000, // 90 second timeout
      defaultHeaders: {
        "HTTP-Referer": "https://github.com/Aryan-Yogesh/learning-os",
        "X-Title": "Learning OS",
      },
    });

    const prompt = `Extract a structured learning roadmap from the HTML content below.

CRITICAL RULES:
1. Extract EVERY phase/section, milestone/week, topic, resource link (with full URL), and project.
2. Resources MUST include the full href URL. Look for <a> tags with href attributes.
3. Projects MUST include title, description, and tech stack chips/tags.
4. Each milestone MUST have non-empty topics[], resources[], and projects[] arrays where data exists.
5. Do NOT skip any content. Extract everything.

OUTPUT FORMAT — a single JSON object matching this schema exactly:
{
  "title": "string — the roadmap title from h1",
  "description": "string — subtitle/description text",
  "emoji": "string — a relevant emoji for the topic",
  "tags": ["string array of relevant technology tags"],
  "phases": [
    {
      "title": "string — phase name without 'Phase 01' prefix",
      "description": "string — week range like 'Weeks 1-3'",
      "order": 1,
      "color": "blue|indigo|purple|amber|emerald|rose|zinc",
      "milestones": [
        {
          "title": "string — week/milestone title",
          "weekNumber": "Week 01",
          "order": 1,
          "description": "string — optional why/description",
          "topics": [
            { "title": "string — topic name", "description": "optional detail" }
          ],
          "resources": [
            { "title": "string — link text without emojis", "url": "https://full-url", "type": "video|documentation|book|article|link" }
          ],
          "projects": [
            { "title": "string — project name", "description": "string — what to build", "techStack": ["tech1", "tech2"] }
          ]
        }
      ]
    }
  ]
}

Respond ONLY with the JSON object. No markdown, no explanation, no code blocks.

FILE CONTENT:
${content.substring(0, 40000)}
`;

    const messages: { role: "system" | "user"; content: string }[] = [
      { role: "system", content: "You are a JSON extraction engine. You parse HTML learning roadmaps and output structured JSON. You never skip resources, projects, or topics. You always include full URLs from href attributes. You respond with only valid JSON, no markdown formatting." },
      { role: "user", content: prompt },
    ];

    // Build the list of models to try: primary first, then fallbacks
    const isGoogleAI = baseURL && baseURL.includes("generativelanguage.googleapis.com");
    const fallbackModels = isGoogleAI
      ? ["gemini-2.5-flash", "gemini-2.0-flash-lite", "gemini-2.5-pro"]
      : FALLBACK_MODELS;

    const modelsToTry = Array.from(new Set([primaryModel, ...fallbackModels]));

    let resultText: string | null = null;

    for (const model of modelsToTry) {
      try {
        console.log(`AI parser: trying model ${model}...`);
        resultText = await callWithRetry(openai, model, messages);
        if (resultText) break;
      } catch (e: any) {
        console.warn(`AI parser: model ${model} failed (${e?.status || "unknown"}), trying next...`);
        continue;
      }
    }

    if (!resultText) return null;

    // Clean potential markdown wrappers if the model didn't obey instructions
    resultText = resultText.trim();
    if (resultText.startsWith("```")) {
      resultText = resultText.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
    }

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
