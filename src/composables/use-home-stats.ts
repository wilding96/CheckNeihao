/**
 * use-home-stats — 首页两张数据卡的本地统计（纯前端，无后端）
 *
 * 用途：
 *  - 「今日已答 N 题」：当日答题完成计数（每日一题 / 场景题各计一次），跨天清零
 *  - 「内耗值 XX%」：最近一次答题结果的内耗百分比，跨天保留（「没测过」= null）
 *
 * 存储：单一新键 neihao_home_stats_v1，不改动任何现有存储键（mood/天气/打卡/心情卡等）。
 * 写入时机：答题完成时（quiz goToResult / daily onOptionClick）调用 recordAnswerCompletion。
 */

const STORAGE_KEY = "neihao_home_stats_v1";

export interface HomeStats {
    /** 计数所属日期（本地 YYYY-MM-DD），跨天自动清零 */
    dateKey: string;
    /** 当日答题完成计数 */
    count: number;
    /** 最近一次答题结果的内耗百分比（0-100）；从未答题为 null */
    score: number | null;
}

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

function dateKey(date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function emptyStats(): HomeStats {
    return { dateKey: dateKey(), count: 0, score: null };
}

function normalize(value: unknown): HomeStats {
    if (!value || typeof value !== "object") return emptyStats();
    const raw = value as Partial<HomeStats>;
    const count = typeof raw.count === "number" && raw.count >= 0 ? Math.floor(raw.count) : 0;
    const score =
        typeof raw.score === "number" && raw.score >= 0 && raw.score <= 100
            ? Math.round(raw.score)
            : null;
    const key = typeof raw.dateKey === "string" && raw.dateKey ? raw.dateKey : dateKey();
    return { dateKey: key, count, score };
}

export function loadHomeStats(): HomeStats {
    try {
        const raw = uni.getStorageSync(STORAGE_KEY);
        const parsed = typeof raw === "string" && raw ? JSON.parse(raw) : raw;
        return normalize(parsed);
    } catch {
        return emptyStats();
    }
}

/** 答题完成时写入：当日计数 +1（跨天清零），并记录最近内耗值 */
export function recordAnswerCompletion(neihaoPercent: number, date = new Date()): void {
    const clamped = Math.max(0, Math.min(100, Math.round(neihaoPercent || 0)));
    const today = dateKey(date);
    const current = loadHomeStats();
    const next: HomeStats = {
        dateKey: today,
        count: (current.dateKey === today ? current.count : 0) + 1,
        score: clamped,
    };
    try {
        uni.setStorageSync(STORAGE_KEY, next);
    } catch {
        // 本地存储不可用时静默，避免打断答题流程。
    }
}

/** 今日已答 N 题（跨天返回 0） */
export function getTodayAnswerCount(date = new Date()): number {
    const current = loadHomeStats();
    return current.dateKey === dateKey(date) ? current.count : 0;
}

/** 最近一次答题结果的内耗值（0-100）；从未答题返回 null */
export function getLatestNeihaoValue(): number | null {
    return loadHomeStats().score;
}
