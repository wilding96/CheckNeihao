import { moodDateKey } from "@/composables/use-mood-cards";

const STORAGE_KEY = "neihao_mood_weather_v1";

export type MoodWeatherRecords = Record<string, string>;

export function loadMoodWeatherRecords(): MoodWeatherRecords {
    try {
        const raw = uni.getStorageSync(STORAGE_KEY);
        const parsed =
            typeof raw === "string" && raw ? JSON.parse(raw) : raw;
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return {};
        }
        const records: MoodWeatherRecords = {};
        for (const [key, value] of Object.entries(parsed)) {
            if (typeof value === "string") records[key] = value;
        }
        return records;
    } catch {
        return {};
    }
}

export function getTodayMoodKey(date = new Date()): string | null {
    const records = loadMoodWeatherRecords();
    return records[moodDateKey(date)] ?? null;
}

export function setTodayMoodKey(moodKey: string, date = new Date()): void {
    const records = loadMoodWeatherRecords();
    records[moodDateKey(date)] = moodKey;
    try {
        uni.setStorageSync(STORAGE_KEY, records);
    } catch {
        // 本地存储不可用时保留会话内的选择。
    }
}
