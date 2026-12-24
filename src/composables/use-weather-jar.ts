/**
 * use-weather-jar — 情绪天气瓶聚合与本地状态（纯函数 + uni storage）
 *
 * - 只读 neihao_mood_weather_v1（经 loadMoodWeatherRecords），绝不写入它
 * - 自己的装饰状态存 neihao_weather_jar_v1 = { version: 1, shakes, lastShakeDate }
 * - getWeatherJarSummary(now, records?)：传入 records 时完全不依赖 uni，便于单测
 */
import {
    loadMoodWeatherRecords,
    type MoodWeatherRecords,
} from "@/composables/use-mood-weather";
import {
    WEATHER_JAR_ORDER,
    isMoodWeatherKey,
    type MoodWeatherKey,
} from "@/data/weather-jar";

export type { MoodWeatherKey } from "@/data/weather-jar";

export interface WeatherJarDay {
    dateKey: string;
    moodKey: MoodWeatherKey | null;
}

export interface WeatherJarSummary {
    days: WeatherJarDay[];
    recordedDays: number;
    counts: Record<MoodWeatherKey, number>;
    dominant: MoodWeatherKey | null;
}

export interface WeatherJarState {
    version: 1;
    shakes: number;
    lastShakeDate: string;
}

export const WEATHER_JAR_STORAGE_KEY = "neihao_weather_jar_v1";
export const WEATHER_JAR_WINDOW_DAYS = 7;

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

/** 本地日期 key：YYYY-MM-DD（不用 toISOString） */
export function jarDateKey(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function emptyCounts(): Record<MoodWeatherKey, number> {
    return { sunny: 0, breeze: 0, cloudy: 0, rain: 0, storm: 0 };
}

export function defaultWeatherJarState(): WeatherJarState {
    return { version: 1, shakes: 0, lastShakeDate: "" };
}

/**
 * 聚合近 7 个自然日（D-6..D0，含今天）的情绪天气。
 * 纯函数：records 缺省时才读取只读的 loadMoodWeatherRecords()。
 */
export function getWeatherJarSummary(
    now: Date = new Date(),
    records: MoodWeatherRecords = loadMoodWeatherRecords(),
): WeatherJarSummary {
    const safeRecords: MoodWeatherRecords =
        records && typeof records === "object" && !Array.isArray(records) ? records : {};
    const counts = emptyCounts();
    const days: WeatherJarDay[] = [];
    const baseY = now.getFullYear();
    const baseM = now.getMonth();
    const baseD = now.getDate();

    for (let offset = -(WEATHER_JAR_WINDOW_DAYS - 1); offset <= 0; offset += 1) {
        const date = new Date(baseY, baseM, baseD + offset);
        const dateKey = jarDateKey(date);
        const raw = safeRecords[dateKey];
        const moodKey = isMoodWeatherKey(raw) ? raw : null;
        if (moodKey) counts[moodKey] += 1;
        days.push({ dateKey, moodKey });
    }

    const recordedDays = days.filter((day) => day.moodKey !== null).length;

    // 并列时按 sunny→breeze→cloudy→rain→storm 顺序取先
    let dominant: MoodWeatherKey | null = null;
    let bestCount = 0;
    for (const key of WEATHER_JAR_ORDER) {
        if (counts[key] > bestCount) {
            bestCount = counts[key];
            dominant = key;
        }
    }

    return { days, recordedDays, counts, dominant };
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

export function normalizeWeatherJarState(raw: unknown): WeatherJarState {
    let value: unknown = raw;
    if (typeof value === "string" && value) {
        try {
            value = JSON.parse(value);
        } catch {
            return defaultWeatherJarState();
        }
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return defaultWeatherJarState();
    }
    const data = value as Partial<WeatherJarState>;
    if (data.version !== 1) return defaultWeatherJarState();
    const shakes =
        typeof data.shakes === "number" && Number.isFinite(data.shakes) && data.shakes > 0
            ? Math.trunc(data.shakes)
            : 0;
    const lastShakeDate =
        typeof data.lastShakeDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(data.lastShakeDate)
            ? data.lastShakeDate
            : "";
    return { version: 1, shakes, lastShakeDate };
}

export function loadWeatherJarState(): WeatherJarState {
    return normalizeWeatherJarState(readStorage(WEATHER_JAR_STORAGE_KEY));
}

/** 记一次摇瓶：shakes + 1，lastShakeDate = 今天（失败静默，仍返回新状态） */
export function recordShake(now: Date = new Date()): WeatherJarState {
    const current = loadWeatherJarState();
    const next: WeatherJarState = {
        version: 1,
        shakes: current.shakes + 1,
        lastShakeDate: jarDateKey(now),
    };
    writeStorage(WEATHER_JAR_STORAGE_KEY, next);
    return next;
}
