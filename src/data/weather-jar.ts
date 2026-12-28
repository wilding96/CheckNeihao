/**
 * weather-jar — 情绪天气瓶文案与配置（纯数据，无副作用）
 *
 * 只做回顾与陪伴，不做任何预判；文案只描述已经记下的天气。
 */
import type { PetAction } from "./desktop-pets";

export type MoodWeatherKey = "sunny" | "breeze" | "cloudy" | "rain" | "storm";

/** 主天气并列时的优先顺序（也是瓶子图层的展示顺序） */
export const WEATHER_JAR_ORDER: MoodWeatherKey[] = [
    "sunny",
    "breeze",
    "cloudy",
    "rain",
    "storm",
];

export const WEATHER_JAR_LABELS: Record<MoodWeatherKey, string> = {
    sunny: "晴朗",
    breeze: "微风",
    cloudy: "阴天",
    rain: "小雨",
    storm: "暴雨",
};

export function isMoodWeatherKey(value: unknown): value is MoodWeatherKey {
    return typeof value === "string" && (WEATHER_JAR_ORDER as string[]).includes(value);
}

export type ShakeGroup = "today" | "weekly" | "empty";

export interface ShakeReaction {
    text: string;
    action: PetAction;
}

/** 摇瓶反应：今日情绪 / 本周主天气 / 空瓶，各 4 条（共 12 条） */
export const SHAKE_REACTIONS: Record<ShakeGroup, ShakeReaction[]> = {
    today: [
        { text: "今天这瓶颜色挺亮，状态在线嘛。", action: "happy" },
        { text: "今天有点闷？摇一摇，我陪你听瓶子里响。", action: "wave" },
        { text: "瓶子里今天装的是你的天气，别急着评价它。", action: "heart" },
        { text: "今天的云和太阳都记下了，明天继续。", action: "idle" },
    ],
    weekly: [
        { text: "这一周晴晴雨雨，都装进瓶子里了。", action: "happy" },
        { text: "瓶子晃起来有回声，这一周你过得挺满。", action: "spin" },
        { text: "阴天和雨天也没关系，它们只是路过的天气。", action: "shy" },
        { text: "一周的天气都在里面，慢慢看。", action: "wave" },
    ],
    empty: [
        { text: "瓶子还空着，去记一下今天的天气吧。", action: "wave" },
        { text: "空瓶子摇起来只有回声，等你来装满。", action: "shy" },
        { text: "先在首页记下今天的天气，瓶子才有力气晃。", action: "idle" },
        { text: "空空的也挺干净，明天再来添一层。", action: "sleep" },
    ],
};

/** 周回响基础句（按记录天数分档） */
export const WEEKLY_BASE_LINES: Record<"none" | "few" | "some" | "most", string> = {
    none: "这 7 天瓶子还空着，去首页记一次今天的天气吧。",
    few: "这 7 天你刚记了没几天，瓶子才起了个头。",
    some: "这 7 天记了一半左右，瓶子里已经有自己的天气了。",
    most: "这 7 天几乎天天都记了，瓶子装得满满的。",
};

/** 按 dominant 补的一句（无记录/无主天气时不补） */
export const WEEKLY_DOMINANT_LINES: Record<MoodWeatherKey, string> = {
    sunny: "阳光占了上风，这周整体偏亮。",
    breeze: "微风最多，这周大多时候是轻轻晃着的。",
    cloudy: "阴天最多，这周偶尔有点闷。",
    rain: "小雨最多，这周下了好几场心情雨。",
    storm: "暴雨最多，这周情绪起伏不小，记得歇一歇。",
};

export function pickShakeGroup(
    todayMood: MoodWeatherKey | null,
    recordedDays: number,
): ShakeGroup {
    if (recordedDays <= 0) return "empty";
    if (todayMood) return "today";
    return "weekly";
}

export function getWeeklyBaseLine(recordedDays: number): string {
    if (recordedDays <= 0) return WEEKLY_BASE_LINES.none;
    if (recordedDays <= 2) return WEEKLY_BASE_LINES.few;
    if (recordedDays <= 5) return WEEKLY_BASE_LINES.some;
    return WEEKLY_BASE_LINES.most;
}

/** 周回响总结：基础句 + （有主天气时）补一句 */
export function buildWeeklyEcho(
    recordedDays: number,
    dominant: MoodWeatherKey | null,
): string {
    const base = getWeeklyBaseLine(recordedDays);
    if (recordedDays <= 0 || !dominant) return base;
    return `${base}${WEEKLY_DOMINANT_LINES[dominant]}`;
}

export const EMPTY_JAR_TEXT = "瓶子还空着";
export const WEATHER_JAR_DISCLAIMER = "纯属娱乐 · 不构成任何心理诊断";
