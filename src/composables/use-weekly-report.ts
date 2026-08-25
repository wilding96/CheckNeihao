/**
 * use-weekly-report — 本周内耗报告（纯本地数据，无后端）
 *
 * 数据源：daily_records（日期/选项/得分）。
 * 周定义：周一 ~ 周日。本周无任何打卡记录时返回 null。
 */

import {
  getDailyRecords,
  getQuestionForDate,
} from "@/composables/use-question-generator";

export interface WeeklyDay {
  date: Date;
  /** 0=周一 … 6=周日 */
  weekday: number;
  /** null = 当天未打卡 */
  score: number | null;
  sceneShort: string;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeeklyReport {
  weekStart: Date;
  weekEnd: Date;
  days: WeeklyDay[];
  collected: number;
  total: number;
  avgScore: number;
  /** 本周得分最高的打卡日 */
  worstDay: WeeklyDay | null;
  /** 本周得分最低的打卡日 */
  bestDay: WeeklyDay | null;
  summary: string;
}

/** 累计有效打卡天数（周报功能的解锁门槛数据） */
export function getCollectedDaysCount(): number {
  return getDailyRecords().filter((r) => r.answered).length;
}

/** 计算本周（周一 ~ 周日）内耗报告；本周无任何打卡记录时返回 null */
export function getWeeklyReport(now: Date = new Date()): WeeklyReport | null {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // 本周一：getDay() 0=周日 → (getDay() + 6) % 7
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));

  // 打卡记录按日期索引
  const recordMap = new Map<string, number>();
  for (const r of getDailyRecords()) {
    if (r.answered) recordMap.set(r.date, r.score);
  }

  const days: WeeklyDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const score = recordMap.get(d.toDateString()) ?? null;
    days.push({
      date: d,
      weekday: i,
      score,
      sceneShort: score !== null ? getQuestionForDate(d).sceneShort : "",
      isToday: d.getTime() === today.getTime(),
      isFuture: d.getTime() > today.getTime(),
    });
  }

  const collectedDays = days.filter((d) => d.score !== null);
  const collected = collectedDays.length;
  if (collected === 0) return null;

  const avgScore = Math.round(
    collectedDays.reduce((s, d) => s + (d.score as number), 0) / collected,
  );
  const sorted = [...collectedDays].sort((a, b) => (a.score as number) - (b.score as number));
  const worstDay = sorted[sorted.length - 1];
  const bestDay = sorted[0];

  let summary: string;
  if (avgScore >= 20) {
    summary = "本周你的大脑替空气无偿加班。建议下周把「关我什么事」设为聊天签名。";
  } else if (avgScore >= 12) {
    summary = "间歇性内耗选手，刹车踩得还行。下周继续给自己减税。";
  } else {
    summary = "本周内耗余额很充足，请保持这个低能耗水平。";
  }
  if (collected < 7) {
    summary += `（已收集 ${collected}/7 天，明天继续攒数据）`;
  }

  return {
    weekStart: monday,
    weekEnd: days[6].date,
    days,
    collected,
    total: 7,
    avgScore,
    worstDay,
    bestDay,
    summary,
  };
}
