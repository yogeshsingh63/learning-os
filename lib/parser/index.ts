import { ParsedRoadmap } from "../types";
import { parseHTML } from "./html-parser";
import { parseMarkdown } from "./markdown-parser";
import { parseJSON } from "./json-parser";
import { parseWithAI } from "./ai-fallback";

export async function parseFile(content: string, fileName: string): Promise<ParsedRoadmap> {
  const ext = fileName.split(".").pop()?.toLowerCase();
  let result: ParsedRoadmap;

  try {
    if (ext === "json") {
      result = parseJSON(content);
    } else if (ext === "html" || ext === "htm") {
      result = parseHTML(content);
    } else if (ext === "md" || ext === "markdown") {
      result = parseMarkdown(content);
    } else {
      // Default to markdown parser for other formats
      result = parseMarkdown(content);
    }
  } catch (error: any) {
    console.error("Local parser error, attempting AI fallback:", error);
    
    // If local parser crashes, try AI fallback directly
    if (process.env.OPENAI_API_KEY) {
      const aiResult = await parseWithAI(content, fileName);
      if (aiResult) {
        return aiResult;
      }
    }
    throw new Error(`Parsing failed: ${error?.message || "Unknown error during parse"}`);
  }

  // If local parser succeeded but confidence is low, try AI fallback
  if ((result.confidence || 0) < 95 && process.env.OPENAI_API_KEY) {
    try {
      const aiResult = await parseWithAI(content, fileName);
      if (aiResult && (aiResult.confidence || 0) > (result.confidence || 0)) {
        return aiResult;
      }
    } catch (e) {
      console.error("AI fallback failed, using local parse result:", e);
    }
  }

  // If confidence remains low and no OpenAI API Key is configured, notify the user
  if ((result.confidence || 0) < 95 && !process.env.OPENAI_API_KEY) {
    if (!result.warnings) {
      result.warnings = [];
    }
    result.warnings.push(
      "Confidence is low (less than 95%). Configure OPENAI_API_KEY in .env.local to enable smart AI parsing, or use the interactive preview below to review, edit, and correct the parsed structure before saving."
    );
  }

  return result;
}
export * from "./html-parser";
export * from "./markdown-parser";
export * from "./json-parser";
