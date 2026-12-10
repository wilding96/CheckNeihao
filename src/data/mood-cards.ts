import type { PetVisual } from "@/data/desktop-pets";

export type MoodCardKind = "normal" | "egg";
export type MoodCardSource = "tutorial" | "daily";

export interface MoodCardTemplate {
    kind: MoodCardKind;
    label: string;
    frontImage: string;
}

export interface MoodCardPreset {
    name: string;
    message: string;
    energy: number;
}

export interface MoodCard {
    id: string;
    kind: MoodCardKind;
    source: MoodCardSource;
    name: string;
    message: string;
    energy: number;
    serial: string;
    dateKey: string;
    obtainedAt: number;
    pet: PetVisual;
}

export const MOOD_CARD_BACK_IMAGE = "/static/mood-cards/back.jpg";

export const MOOD_CARD_TEMPLATES: Record<MoodCardKind, MoodCardTemplate> = {
    normal: {
        kind: "normal",
        label: "普通卡",
        frontImage: "/static/mood-cards/front-normal.jpg",
    },
    egg: {
        kind: "egg",
        label: "彩蛋卡",
        frontImage: "/static/mood-cards/front-egg.jpg",
    },
};

export const TUTORIAL_CARD_PRESETS: Record<MoodCardKind, MoodCardPreset> = {
    normal: {
        name: "准点下班",
        message: "你已经很努力了，今天可以先下班。",
        energy: 30,
    },
    egg: {
        name: "偷偷开心",
        message: "今天不用向任何人解释，你为什么突然心情很好。",
        energy: 88,
    },
};

export const DAILY_CARD_POOLS: Record<MoodCardKind, MoodCardPreset[]> = {
    normal: [
        {
            name: "班味晚期",
            message: "下班打卡之后，把工牌和班味一起留在门口。",
            energy: 28,
        },
        {
            name: "已读不回耐受",
            message: "不想回的消息可以晚点回，你的时间不是别人的待办。",
            energy: 30,
        },
        {
            name: "周末社交抗性",
            message: "周末不营业也没关系，世界不会因为找不到你而停摆。",
            energy: 32,
        },
        {
            name: "孝心离家出走",
            message: "家族群里的关心可以晚点回，先把自己的电充上。",
            energy: 29,
        },
        {
            name: "消息过敏",
            message: "红点不是催命符，晚一点回，天不会塌。",
            energy: 27,
        },
        {
            name: "会议窒息",
            message: "有些会可以只带耳朵，不必把每句话都变成自己的责任。",
            energy: 26,
        },
        {
            name: "画饼过敏",
            message: "大饼先放凉，等它变成真的再认真也不迟。",
            energy: 31,
        },
        {
            name: "边界感缺失",
            message: "你的情绪不是公共区域，不需要对所有人开放。",
            energy: 34,
        },
        {
            name: "周一综合征",
            message: "周一不用满血开机，先跑起来，速度会自己长出来。",
            energy: 24,
        },
        {
            name: "内耗复发",
            message: "又绕回同一个念头也没关系，看见它，就已经走出来一步。",
            energy: 36,
        },
    ],
    egg: [
        {
            name: "天降好运",
            message: "今天的好运不用解释，接住就好。",
            energy: 88,
        },
        {
            name: "被偏爱",
            message: "今天会有人毫无理由地站在你这边。",
            energy: 92,
        },
        {
            name: "无所事事",
            message: "允许自己有一段时间，不产出、不进步、不解释。",
            energy: 90,
        },
    ],
};

function dayIndex(date: Date): number {
    return Math.floor(
        Date.UTC(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
        ) / 86400000,
    );
}

export function getMoodCardPreset(
    kind: MoodCardKind,
    source: MoodCardSource,
    date = new Date(),
): MoodCardPreset {
    if (source === "tutorial") return TUTORIAL_CARD_PRESETS[kind];
    const pool = DAILY_CARD_POOLS[kind];
    const index = ((dayIndex(date) % pool.length) + pool.length) % pool.length;
    return pool[index];
}
