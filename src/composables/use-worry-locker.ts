/**
 * use-worry-locker — 烦恼寄存柜本地存取（纯函数 + uni storage，无后端）
 *
 * 存储：neihao_worry_lockers_v1 =
 *   { version: 1, items: [{ id, text, days, createdDate, dueDate, status, petKey }], releasedCount }
 *
 * - 日期统一本地 YYYY-MM-DD（不用 toISOString）
 * - dueDate = createdDate + days 天；dueDate <= 今天 即视为 due（读取时派生，不依赖后台轮询）
 * - 只读写自己的 key，不碰其它既有存储
 */

export type LockerStatus = "active" | "due";
export type LockerPetKey = "cat" | "pig" | "bear";

export interface WorryItem {
    id: string;
    text: string;
    days: number;
    createdDate: string;
    dueDate: string;
    status: LockerStatus;
    petKey: LockerPetKey;
}

export interface WorryLockerState {
    version: 1;
    items: WorryItem[];
    releasedCount: number;
}

export const WORRY_LOCKER_STORAGE_KEY = "neihao_worry_lockers_v1";
export const WORRY_LOCKER_MAX_ITEMS = 3;
export const WORRY_LOCKER_TEXT_MAX = 30;
export const WORRY_LOCKER_RESEAL_DAYS = 3;
export const WORRY_LOCKER_DAY_OPTIONS: readonly number[] = [1, 3, 7];

export type AddWorryReason = "full" | "empty" | "too-long" | "bad-days" | "bad-pet";

export interface AddWorryResult {
    ok: boolean;
    reason?: AddWorryReason;
    item?: WorryItem;
    state: WorryLockerState;
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const PET_KEYS: readonly string[] = ["cat", "pig", "bear"];
let idCounter = 0;

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

/** 本地日期 key：YYYY-MM-DD */
export function lockerDateKey(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 解析本地日期 key；非法返回 null */
export function parseLockerDateKey(key: string): Date | null {
    if (typeof key !== "string" || !DATE_KEY_RE.test(key)) return null;
    const [y, m, d] = key.split("-").map((n) => Number(n));
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
    const date = new Date(y, m - 1, d);
    if (
        date.getFullYear() !== y ||
        date.getMonth() !== m - 1 ||
        date.getDate() !== d
    ) {
        return null;
    }
    return date;
}

/** 日期 key 加减天数（按本地自然日） */
export function addLockerDays(dateKey: string, days: number): string {
    const base = parseLockerDateKey(dateKey);
    if (!base) return dateKey;
    const next = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate() + Math.trunc(days),
    );
    return lockerDateKey(next);
}

export function defaultWorryLockerState(): WorryLockerState {
    return { version: 1, items: [], releasedCount: 0 };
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
        // 本地存储不可用时静默，不打断页面交互
    }
}

function normalizeItem(raw: unknown): WorryItem | null {
    if (!raw || typeof raw !== "object") return null;
    const value = raw as Partial<WorryItem>;
    if (
        typeof value.id !== "string" ||
        !value.id ||
        typeof value.text !== "string" ||
        !value.text.trim() ||
        typeof value.createdDate !== "string" ||
        typeof value.dueDate !== "string" ||
        !parseLockerDateKey(value.createdDate) ||
        !parseLockerDateKey(value.dueDate) ||
        typeof value.days !== "number" ||
        !Number.isFinite(value.days) ||
        value.days <= 0 ||
        (value.status !== "active" && value.status !== "due") ||
        typeof value.petKey !== "string" ||
        !PET_KEYS.includes(value.petKey)
    ) {
        return null;
    }
    return {
        id: value.id,
        text: value.text.trim().slice(0, WORRY_LOCKER_TEXT_MAX),
        days: Math.trunc(value.days),
        createdDate: value.createdDate,
        dueDate: value.dueDate,
        status: value.status,
        petKey: value.petKey as LockerPetKey,
    };
}

/** 把任意存储值归一为合法状态；坏数据回退默认空状态 */
export function normalizeWorryLockerState(raw: unknown): WorryLockerState {
    let value: unknown = raw;
    if (typeof value === "string" && value) {
        try {
            value = JSON.parse(value);
        } catch {
            return defaultWorryLockerState();
        }
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return defaultWorryLockerState();
    }
    const data = value as Partial<WorryLockerState>;
    if (data.version !== 1 || !Array.isArray(data.items)) {
        return defaultWorryLockerState();
    }
    const items: WorryItem[] = [];
    for (const entry of data.items) {
        const item = normalizeItem(entry);
        if (item) items.push(item);
    }
    const releasedCount =
        typeof data.releasedCount === "number" &&
        Number.isFinite(data.releasedCount) &&
        data.releasedCount > 0
            ? Math.trunc(data.releasedCount)
            : 0;
    return { version: 1, items: items.slice(0, WORRY_LOCKER_MAX_ITEMS), releasedCount };
}

/** 按今天派生到期状态（dueDate <= 今天 则视为 due） */
export function applyDueStatus(
    state: WorryLockerState,
    now: Date = new Date(),
): WorryLockerState {
    const today = lockerDateKey(now);
    return {
        version: 1,
        releasedCount: state.releasedCount,
        items: state.items.map((item) => ({
            ...item,
            status: item.dueDate <= today ? "due" : "active",
        })),
    };
}

/** 读取并派生到期状态；坏数据/存储异常回退空状态 */
export function loadWorryLockers(now: Date = new Date()): WorryLockerState {
    const state = normalizeWorryLockerState(readStorage(WORRY_LOCKER_STORAGE_KEY));
    return applyDueStatus(state, now);
}

function persist(state: WorryLockerState): void {
    writeStorage(WORRY_LOCKER_STORAGE_KEY, state);
}

/** 保管中的件数（active + due 合计） */
export function countUnprocessed(state: WorryLockerState): number {
    return state.items.length;
}

/** 到期件数 */
export function countDue(state: WorryLockerState, now: Date = new Date()): number {
    return applyDueStatus(state, now).items.filter((item) => item.status === "due").length;
}

/** 仅读 storage 的到期件数（首页徽标用） */
export function getDueWorryCount(now: Date = new Date()): number {
    return countDue(loadWorryLockers(now), now);
}

/** 剩余天数提示：今天到期 / 明天到期 / 还有 N 天到期 */
export function getRemainingLabel(dueDate: string, now: Date = new Date()): string {
    const today = lockerDateKey(now);
    if (dueDate <= today) return "今天到期";
    const due = parseLockerDateKey(dueDate);
    const base = parseLockerDateKey(today);
    if (!due || !base) return "今天到期";
    const diff = Math.round(
        (Date.UTC(due.getFullYear(), due.getMonth(), due.getDate()) -
            Date.UTC(base.getFullYear(), base.getMonth(), base.getDate())) /
            86400000,
    );
    if (diff <= 1) return "明天到期";
    return `还有 ${diff} 天到期`;
}

/** 到期优先、其余按到期日升序（页面列表用） */
export function sortWorryItems(items: WorryItem[]): WorryItem[] {
    return items.slice().sort((a, b) => {
        if (a.status !== b.status) return a.status === "due" ? -1 : 1;
        if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
}

/**
 * 新增一件烦恼。
 * - 文本空/超 30 字、天数非法、宠物非法 → 失败并说明原因
 * - 未处理件数已达 3 → { ok: false, reason: "full" }
 */
export function addWorry(
    input: {
        text: string;
        days: number;
        petKey: LockerPetKey;
    },
    now: Date = new Date(),
): AddWorryResult {
    const state = loadWorryLockers(now);
    const text = typeof input?.text === "string" ? input.text.trim() : "";
    if (!text) return { ok: false, reason: "empty", state };
    if (text.length > WORRY_LOCKER_TEXT_MAX) {
        return { ok: false, reason: "too-long", state };
    }
    if (!WORRY_LOCKER_DAY_OPTIONS.includes(input?.days)) {
        return { ok: false, reason: "bad-days", state };
    }
    if (!PET_KEYS.includes(input?.petKey)) {
        return { ok: false, reason: "bad-pet", state };
    }
    if (state.items.length >= WORRY_LOCKER_MAX_ITEMS) {
        return { ok: false, reason: "full", state };
    }
    const createdDate = lockerDateKey(now);
    idCounter += 1;
    const item: WorryItem = {
        id: `w-${createdDate}-${Date.now()}-${idCounter}`,
        text,
        days: input.days,
        createdDate,
        dueDate: addLockerDays(createdDate, input.days),
        status: "active",
        petKey: input.petKey,
    };
    const next: WorryLockerState = {
        version: 1,
        items: [...state.items, item],
        releasedCount: state.releasedCount,
    };
    persist(next);
    return { ok: true, item, state: applyDueStatus(next, now) };
}

/** 撕掉一件到期烦恼：移除并累加「已送走」计数；未到期的件拒绝删除 */
export function tearWorry(
    id: string,
    now: Date = new Date(),
): { ok: boolean; state: WorryLockerState; item?: WorryItem } {
    const state = loadWorryLockers(now);
    const target = state.items.find((item) => item.id === id);
    if (!target) return { ok: false, state };
    const today = lockerDateKey(now);
    const isDue = target.status === "due" || target.dueDate <= today;
    if (!isDue) return { ok: false, state };
    const next: WorryLockerState = {
        version: 1,
        items: state.items.filter((item) => item.id !== id),
        releasedCount: state.releasedCount + 1,
    };
    persist(next);
    return { ok: true, item: target, state: applyDueStatus(next, now) };
}

/** 再存 3 天：dueDate = max(今天, dueDate) + 3 天，回到 active */
export function resealWorry(
    id: string,
    now: Date = new Date(),
): { ok: boolean; state: WorryLockerState; item?: WorryItem } {
    const state = loadWorryLockers(now);
    const target = state.items.find((item) => item.id === id);
    if (!target) return { ok: false, state };
    const today = lockerDateKey(now);
    const base = target.dueDate > today ? target.dueDate : today;
    const dueDate = addLockerDays(base, WORRY_LOCKER_RESEAL_DAYS);
    const next: WorryLockerState = {
        version: 1,
        releasedCount: state.releasedCount,
        items: state.items.map((item) =>
            item.id === id ? { ...item, dueDate, status: "active" as LockerStatus } : item,
        ),
    };
    persist(next);
    const updated = applyDueStatus(next, now).items.find((item) => item.id === id);
    return { ok: true, item: updated, state: applyDueStatus(next, now) };
}
