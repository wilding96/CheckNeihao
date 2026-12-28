/**
 * use-brain-popup — 脑内弹窗拦截器（纯函数 + uni storage）
 *
 * - 按日期种子从文案池抽 12 条/天（同日固定、跨天轮换），其中 3 条为「顽固弹窗」
 * - 自写 hashStr / seededRandom，不改 use-question-generator.ts
 * - 报告存 neihao_popup_report_v1 = { version: 1, dateKey, count, escapedText, doneAt }
 */
import {
    BRAIN_POPUP_COPY,
    BRAIN_POPUP_COUNT,
    BRAIN_POPUP_STUBBORN_COUNT,
} from "@/data/brain-popups";

export interface BrainPopupItem {
    id: string;
    text: string;
    stubborn: boolean;
}

export interface BrainPopupReport {
    version: 1;
    dateKey: string;
    count: number;
    escapedText: string;
    doneAt: number;
}

export const BRAIN_POPUP_REPORT_KEY = "neihao_popup_report_v1";

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

/** 本地日期 key：YYYY-MM-DD（不用 toISOString） */
export function popupDateKey(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 简单字符串 hash（FNV-1a 32 位） */
export function hashStr(input: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i += 1) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}

/** 可复现伪随机（mulberry32） */
export function seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function seededShuffle<T>(items: readonly T[], rand: () => number): T[] {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
    }
    return out;
}

/** 稳定而简单的每日弹窗：同日固定、跨天轮换；3/12 为顽固弹窗（第 1/5/9 条） */
export function getDailyPopups(date: Date = new Date()): BrainPopupItem[] {
    const dateKey = popupDateKey(date);
    const rand = seededRandom(hashStr(`brain-popup-${dateKey}`));
    const pool = seededShuffle(BRAIN_POPUP_COPY, rand);
    const count = Math.min(BRAIN_POPUP_COUNT, pool.length);
    const stubbornIndexes = new Set<number>();
    // 每 4 条第 1 条顽固 → 下标 0,4,8，共 3 条
    const step = Math.max(1, Math.floor(BRAIN_POPUP_COUNT / BRAIN_POPUP_STUBBORN_COUNT));
    for (let i = 0; i < BRAIN_POPUP_STUBBORN_COUNT; i += 1) {
        stubbornIndexes.add(i * step);
    }
    const items: BrainPopupItem[] = [];
    for (let i = 0; i < count; i += 1) {
        items.push({
            id: `${dateKey}-${i}`,
            text: pool[i],
            stubborn: stubbornIndexes.has(i),
        });
    }
    return items;
}

/** 报告里默认的「漏网 1 条」：取每日弹窗最后一条文案 */
export function getEscapedPopupText(popups: BrainPopupItem[]): string {
    if (!popups.length) return "";
    return popups[popups.length - 1].text;
}

function readStorage(key: string): unknown {
    try {
        if (typeof uni === "undefined" || !uni || typeof uni.getStorageSync !== "function") {
            return undefined;
        }
        return uni.getStorageSync(key);
    } catch {
        return undefined;
    }
}

function writeStorage(key: string, value: unknown): void {
    try {
        if (typeof uni === "undefined" || !uni || typeof uni.setStorageSync !== "function") {
            return;
        }
        uni.setStorageSync(key, value);
    } catch {
        // 本地存储不可用时静默
    }
}

export function normalizePopupReport(raw: unknown): BrainPopupReport | null {
    let value: unknown = raw;
    if (typeof value === "string" && value) {
        try {
            value = JSON.parse(value);
        } catch {
            return null;
        }
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const data = value as Partial<BrainPopupReport>;
    if (
        data.version !== 1 ||
        typeof data.dateKey !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data.dateKey) ||
        typeof data.count !== "number" ||
        !Number.isFinite(data.count) ||
        data.count < 0 ||
        typeof data.escapedText !== "string" ||
        typeof data.doneAt !== "number" ||
        !Number.isFinite(data.doneAt)
    ) {
        return null;
    }
    return {
        version: 1,
        dateKey: data.dateKey,
        count: Math.trunc(data.count),
        escapedText: data.escapedText,
        doneAt: data.doneAt,
    };
}

export function loadPopupReport(): BrainPopupReport | null {
    return normalizePopupReport(readStorage(BRAIN_POPUP_REPORT_KEY));
}

/** 只返回当天的报告；之前的报告视为没有 */
export function getTodayPopupReport(now: Date = new Date()): BrainPopupReport | null {
    const report = loadPopupReport();
    if (!report) return null;
    return report.dateKey === popupDateKey(now) ? report : null;
}

/**
 * 写入（或覆盖）当天报告，返回新报告对象。
 * dateBase 取「本轮开始日期」：跨午夜完成时报告仍归属开始那天，doneAt 仍记录实际完成时间。
 */
export function savePopupReport(
    input: { count: number; escapedText: string },
    now: Date = new Date(),
    dateBase: Date = now,
): BrainPopupReport {
    const report: BrainPopupReport = {
        version: 1,
        dateKey: popupDateKey(dateBase),
        count: Math.max(0, Math.trunc(Number(input?.count) || 0)),
        escapedText: typeof input?.escapedText === "string" ? input.escapedText : "",
        doneAt: now.getTime(),
    };
    writeStorage(BRAIN_POPUP_REPORT_KEY, report);
    return report;
}

export type PopupShowAction = "keep" | "refresh-idle" | "reset-idle";

/**
 * onShow 跨日判定：
 * - playing 中一律保持本轮（不打断正在关的弹窗）
 * - report 态只在同一天保留报告，跨日回到 idle 重建今日弹窗
 * - idle 每次 onShow 都重建今日弹窗/今日报告
 */
export function resolvePopupShowAction(
    phase: "idle" | "playing" | "report",
    viewDateKey: string,
    todayKey: string,
): PopupShowAction {
    if (phase === "playing") return "keep";
    if (phase === "report") return viewDateKey === todayKey ? "keep" : "reset-idle";
    return "refresh-idle";
}

/** 报告结语：按日期种子固定挑一句 */
export function pickReportEnding(
    endings: readonly string[],
    date: Date = new Date(),
): string {
    if (!endings.length) return "";
    const rand = seededRandom(hashStr(`brain-popup-ending-${popupDateKey(date)}`));
    return endings[Math.floor(rand() * endings.length) % endings.length];
}
