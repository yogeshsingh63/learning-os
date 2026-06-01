import { NextRequest, NextResponse } from "next/server";
import { parseFile } from "@/lib/parser";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // Enforce 5MB limit
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File size exceeds the 5MB limit." }, { status: 400 });
    }

    const fileName = file.name;
    const ext = fileName.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["html", "htm", "md", "markdown", "json"];

    if (!ext || !allowedExtensions.includes(ext)) {
      return NextResponse.json(
        { error: "Invalid file extension. Please upload a .html, .md, or .json file." },
        { status: 400 }
      );
    }

    const fileContent = await file.text();
    const parsedData = await parseFile(fileContent, fileName);

    return NextResponse.json(parsedData);
  } catch (error: any) {
    console.error("Parse API route error:", error);
    return NextResponse.json(
      { error: error?.message || "An unexpected error occurred during parsing." },
      { status: 500 }
    );
  }
}
