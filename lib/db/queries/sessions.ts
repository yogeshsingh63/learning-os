import { db } from "../index";
import { sql, eq } from "drizzle-orm";
import { studySessions, roadmaps, topics } from "../schema";

export async function getOverviewStats() {
  // 1. Total roadmaps
  const roadmapsCount = await db
    .select({ count: sql<number>`count(${roadmaps.id})::int` })
    .from(roadmaps);
  const totalRoadmaps = roadmapsCount[0]?.count || 0;

  // 2. Total & completed topics
  const topicsCount = await db
    .select({
      total: sql<number>`count(${topics.id})::int`,
      completed: sql<number>`count(case when ${topics.status} = 'completed' then 1 end)::int`,
    })
    .from(topics);
  const { total: totalTopics, completed: completedTopics } = topicsCount[0] || { total: 0, completed: 0 };

  // 3. Hours this week
  const weekSessions = await db
    .select({
      duration: sql<number>`sum(${studySessions.durationMinutes})::int`,
    })
    .from(studySessions)
    .where(sql`started_at >= now() - interval '7 days'`);
  const totalMinutes = weekSessions[0]?.duration || 0;
  const hoursThisWeek = Math.round((totalMinutes / 60) * 10) / 10; // round to 1 decimal

  // 4. Streak calculation
  const sessions = await db.query.studySessions.findMany({
    orderBy: (studySessions, { desc }) => [desc(studySessions.startedAt)],
  });

  const activeDays = new Set(
    sessions.map((s) => {
      // Convert to local YYYY-MM-DD string
      const date = new Date(s.startedAt);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    })
  );

  let currentStreak = 0;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

  if (activeDays.has(todayStr) || activeDays.has(yesterdayStr)) {
    let checkDate = activeDays.has(todayStr) ? today : yesterday;
    while (true) {
      const checkStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, "0")}-${String(checkDate.getDate()).padStart(2, "0")}`;
      if (activeDays.has(checkStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  }

  return {
    totalRoadmaps,
    completedTopics,
    totalTopics,
    hoursThisWeek,
    currentStreak,
  };
}

export async function getWeeklyStudyStats() {
  const last7Days: { dateStr: string; label: string; minutes: number }[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    
    last7Days.push({
      dateStr,
      label,
      minutes: 0,
    });
  }

  const recentSessions = await db.query.studySessions.findMany({
    where: sql`started_at >= now() - interval '7 days'`,
  });

  recentSessions.forEach((s) => {
    const date = new Date(s.startedAt);
    const sDateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const day = last7Days.find((d) => d.dateStr === sDateStr);
    if (day) {
      day.minutes += s.durationMinutes || 0;
    }
  });

  return last7Days;
}
