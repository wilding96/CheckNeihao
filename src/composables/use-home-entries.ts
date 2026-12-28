/**
 * use-home-entries — 首页「今日选项」候选池轮换（10 个候选）+ 内耗小测随机场景（纯前端，无后端）
 *
 * 数据与逻辑全部为纯函数 + uni storage，不依赖图片或 @/ 别名，
 * 方便 node --test 直接 import。
 *
 * 存储：
 *  - neihao_home_entries_v1 — 今日选项批次偏移（整数 0-9；首次/无存档 = 0 = 原设计稿 5 格）
 *  - neihao_quiz_last_scene_v1 — 内耗小测上一次随机到的场景 id（连续两次不重复）
 * 不改动任何现有存储键。
 */

export type HomeEntryKey =
    | "daily"
    | "relax"
    | "fish"
    | "quiz"
    | "rank"
    | "calendar"
    | "mood"
    | "locker"
    | "weatherjar"
    | "popup";

/** 候选池顺序：前 5 个 = 设计稿原 5 格，后 5 个为「换一批」扩展入口 */
export const HOME_ENTRY_POOL: readonly HomeEntryKey[] = [
    "daily",
    "relax",
    "fish",
    "quiz",
    "rank",
    "calendar",
    "mood",
    "locker",
    "weatherjar",
    "popup",
];

/** 每批展示 5 格 */
export const HOME_ENTRY_BATCH_SIZE = 5;

export const HOME_ENTRY_STORAGE_KEY = "neihao_home_entries_v1";
export const QUIZ_LAST_SCENE_STORAGE_KEY = "neihao_quiz_last_scene_v1";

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
        // 本地存储不可用时静默，避免打断首页交互。
    }
}

/** 把任意输入归一为 0..pool-1 的整数偏移；坏数据回退到 0 */
export function normalizeEntryOffset(value: unknown): number {
    const size = HOME_ENTRY_POOL.length;
    let n: number;
    if (typeof value === "number") {
        n = value;
    } else if (typeof value === "string" && value.trim() !== "") {
        n = Number(value);
    } else {
        return 0;
    }
    if (!Number.isFinite(n)) return 0;
    return ((Math.trunc(n) % size) + size) % size;
}

/** 取第 offset 批的 5 个入口（环形窗口，批内不重复）；offset 0 = 原设计稿 5 格 */
export function getEntryBatch(offset: unknown): HomeEntryKey[] {
    const start = normalizeEntryOffset(offset);
    const size = HOME_ENTRY_POOL.length;
    const batch: HomeEntryKey[] = [];
    for (let i = 0; i < HOME_ENTRY_BATCH_SIZE; i += 1) {
        batch.push(HOME_ENTRY_POOL[(start + i) % size]);
    }
    return batch;
}

/** 下一批偏移 = 当前 +1（模 10 循环） */
export function nextEntryOffset(offset: unknown): number {
    const size = HOME_ENTRY_POOL.length;
    return (normalizeEntryOffset(offset) + 1) % size;
}

/** 读取上次保存的批次偏移；首次/坏数据 = 0 */
export function loadHomeEntryOffset(): number {
    return normalizeEntryOffset(readStorage(HOME_ENTRY_STORAGE_KEY));
}

/** 保存批次偏移（只存归一后的整数） */
export function saveHomeEntryOffset(offset: unknown): number {
    const normalized = normalizeEntryOffset(offset);
    writeStorage(HOME_ENTRY_STORAGE_KEY, normalized);
    return normalized;
}

/**
 * 从候选场景里随机抽一个，排除上一次场景（5 选 1 → 4 选 1）。
 * rng 可注入，方便单测；越界返回会夹到合法下标。
 */
export function pickRandomScene(
    sceneIds: readonly string[],
    last: string | null | undefined,
    rng: () => number = Math.random,
): string {
    if (!sceneIds || sceneIds.length === 0) return "";
    const candidates = sceneIds.filter((id) => id !== last);
    const pool = candidates.length > 0 ? candidates : sceneIds.slice();
    const raw = rng();
    const ratio = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
    return pool[Math.floor(ratio * pool.length)];
}

/** 读取上一次随机到的场景（无记录/坏数据 = null） */
export function loadLastQuizScene(): string | null {
    const raw = readStorage(QUIZ_LAST_SCENE_STORAGE_KEY);
    return typeof raw === "string" && raw ? raw : null;
}

export function saveLastQuizScene(sceneId: string): void {
    if (sceneId) writeStorage(QUIZ_LAST_SCENE_STORAGE_KEY, sceneId);
}

/** 内耗小测：随机抽一个场景（不与上次重复）并记住本次结果 */
export function pickNextQuizScene(
    sceneIds: readonly string[],
    rng: () => number = Math.random,
): string {
    const picked = pickRandomScene(sceneIds, loadLastQuizScene(), rng);
    if (picked) saveLastQuizScene(picked);
    return picked;
}
