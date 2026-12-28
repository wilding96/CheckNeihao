import type { PetSpecies, PetVisual } from "@/data/desktop-pets";

export type MoodCardKind = "normal" | "egg" | "duo";
export type MoodCardSource = "tutorial" | "daily";

export const MOOD_CARD_DAILY_EGG_RATE = 0.12;
export const MOOD_CARD_DUO_DRAW_THRESHOLD = 5;
export const MOOD_CARD_DUO_LATE_HOUR = 23;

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
    /** DUO 双宠彩蛋卡的第二只宠物 */
    pet2?: PetVisual;
    /** 处方笺背面的私密备注 */
    note?: string;
    /** 处方笺「今日印章」盖章时间戳 */
    stampedAt?: number;
}

export const MOOD_CARD_BACK_IMAGE = "/static/mood-cards/back.jpg";

/** 展柜底图：图鉴墙（奶油暖黄墙面 + 云朵彩虹橘猫） */
export const MOOD_GALLERY_WALL_BG = "/static/mood-cards/gallery-wall.jpg";

/** 展柜底图：展台（暖黄聚光灯 + 低矮圆形展台） */
export const MOOD_GALLERY_STAGE_BG = "/static/mood-cards/gallery-stage.jpg";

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
    duo: {
        kind: "duo",
        label: "双宠彩蛋卡",
        frontImage: "/static/mood-cards/front-egg.jpg",
    },
};

export const MOOD_CARD_SPECIES_MARK: Record<PetSpecies, string> = {
    cat: "CAT",
    pig: "PIG",
    bear: "BEAR",
};

export const MOOD_CARD_SPECIES_LABEL: Record<PetSpecies, string> = {
    cat: "猫",
    pig: "猪",
    bear: "熊",
};

/** 心情卡新设计稿物种展示名（橘猫 / 粉猪 / 棕熊）；旧表保留给分享图沿用 */
export const MOOD_CARD_SPECIES_DISPLAY: Record<PetSpecies, string> = {
    cat: "橘猫",
    pig: "粉猪",
    bear: "棕熊",
};

/** 正面右下角压卡角圆形印章的中文简称 */
export const MOOD_CARD_SPECIES_SEAL: Record<PetSpecies, string> = {
    cat: "喵",
    pig: "猪",
    bear: "熊",
};

/** 心情卡新 IP 透明插画（猫 / 猪 / 熊均走设计稿新插画） */
export const MOOD_CARD_ART = {
    catIdle: "/static/mood-cards/art/cat-idle.png",
    catLie: "/static/mood-cards/art/cat-lie.png",
    catAvatar: "/static/mood-cards/art/cat-avatar.png",
    pigLie: "/static/mood-cards/art/pig-lie.png",
    pigAvatar: "/static/mood-cards/art/pig-avatar.png",
    bearFront: "/static/mood-cards/art/bear-front.png",
} as const;

export interface MoodCardSpeciesArt {
    /** 卡片正面主角插画（无则走 PetMascot） */
    lie: string;
    /** 背面处方笺头像（贴纸 / 头像图，无则走 PetMascot badge） */
    avatar: string;
    /** 头像是否自带奶油方框贴纸（橘猫头像从设计稿整块裁切） */
    sticker: boolean;
}

export const MOOD_CARD_SPECIES_ART: Record<PetSpecies, MoodCardSpeciesArt | null> = {
    cat: {
        lie: MOOD_CARD_ART.catLie,
        avatar: MOOD_CARD_ART.catAvatar,
        sticker: true,
    },
    bear: {
        lie: MOOD_CARD_ART.bearFront,
        avatar: MOOD_CARD_ART.bearFront,
        sticker: false,
    },
    pig: {
        lie: MOOD_CARD_ART.pigLie,
        avatar: MOOD_CARD_ART.pigAvatar,
        sticker: true,
    },
};

/** 处方笺背面：每个物种的今日建议 */
export const MOOD_CARD_PRESCRIPTIONS: Record<PetSpecies, string> = {
    cat: "今天像猫一样，只回应真正想回应的消息，剩下的时间留给自己晒太阳。",
    pig: "先吃点热的，再睡个整觉；天塌下来，也等吃饱了再说。",
    bear: "不必一直保持警觉，今天可以慢一点、笨拙一点，也没关系。",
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
    duo: {
        name: "双宠护航",
        message: "今天有两只小家伙一起挡在你和烦心事中间。",
        energy: 96,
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
    duo: [
        {
            name: "双宠同框",
            message: "今天不用一个人扛，两只小家伙左右各站一边。",
            energy: 96,
        },
        {
            name: "深夜护航",
            message: "这么晚还没睡，它们替你守着最后一点安静。",
            energy: 94,
        },
        {
            name: "五抽保底",
            message: "攒够五次的好运终于凑齐，今天两只一起出现。",
            energy: 98,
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

export function isSecretMoodCardKind(kind: MoodCardKind): boolean {
    return kind === "egg" || kind === "duo";
}

/** 累计抽卡满 5 次，或深夜 23 点后抽卡，触发 DUO 双宠彩蛋卡 */
export function shouldTriggerDuo(drawCount: number, date = new Date()): boolean {
    return (
        drawCount >= MOOD_CARD_DUO_DRAW_THRESHOLD ||
        date.getHours() >= MOOD_CARD_DUO_LATE_HOUR
    );
}

export function resolveMoodCardKind(
    drawCount: number,
    date = new Date(),
    random: () => number = Math.random,
    eggRate = MOOD_CARD_DAILY_EGG_RATE,
): MoodCardKind {
    if (shouldTriggerDuo(drawCount, date)) return "duo";
    return random() < eggRate ? "egg" : "normal";
}

export function formatMoodCardSerial(
    kind: MoodCardKind,
    dateKey: string,
    sequence: number,
): string {
    const compact = dateKey.replace(/-/g, "");
    const seq = String(Math.max(1, Math.floor(sequence))).padStart(2, "0");
    const prefix = kind === "duo" ? "NH-DUO" : "NH";
    return `${prefix}-${compact}-${seq}`;
}

export function parseMoodCardSequence(serial: string): number {
    const match = /-(\d+)\s*$/.exec(serial);
    const value = match ? Number.parseInt(match[1], 10) : 1;
    return Number.isFinite(value) && value > 0 ? value : 1;
}

/** 卡面顶部限量编号：普通 STANDARD · 042 / 彩蛋 SECRET · SP-01 */
export function formatMoodCardEdition(
    kind: MoodCardKind,
    sequence: number,
): string {
    const seq = Math.max(1, Math.floor(sequence));
    if (kind === "normal") {
        return `STANDARD · ${String(seq).padStart(3, "0")}`;
    }
    if (kind === "duo") {
        return `SECRET · DUO-${String(seq).padStart(2, "0")}`;
    }
    return `SECRET · SP-${String(seq).padStart(2, "0")}`;
}
