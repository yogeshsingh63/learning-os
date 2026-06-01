import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    let dbStatus = false;
    try {
      await db.execute(sql`SELECT 1`);
      dbStatus = true;
    } catch (e) {
      console.error("DB check error:", e);
    }

    return NextResponse.json({
      databaseConnected: dbStatus,
      openaiKeyConfigured: !!process.env.OPENAI_API_KEY,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to load environment details" },
      { status: 500 }
    );
  }
}
