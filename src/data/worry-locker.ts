/**
 * worry-locker — 烦恼寄存柜的文案与配置（纯数据，无副作用）
 *
 * 40 条预设烦恼 = 5 组场景 × 8 条；全部口语、不指具体真人、不含医疗词。
 * 话术按「封存 / 到期提醒 / 撕掉 / 再存 3 天 / 状态」分组，每种宠物每种操作 ≥2 条。
 */

export type WorryPetKey = "cat" | "pig" | "bear";

export interface WorryGroup {
    key: string;
    label: string;
    items: string[];
}

/** 最多同时保管 3 件（active + due 合计） */
export const MAX_LOCKER_ITEMS = 3;
/** 「再存 3 天」固定天数 */
export const RESEAL_DAYS = 3;
/** 可选保管天数 */
export const LOCKER_DAY_OPTIONS = [1, 3, 7] as const;

/** 自写烦恼字数上限 */
export const WORRY_TEXT_MAX = 30;

export const WORRY_GROUPS: WorryGroup[] = [
    {
        key: "work",
        label: "工作学习",
        items: [
            "方案改了第五版，还是没底",
            "明天汇报怕讲砸了",
            "邮件写完读了三遍不敢发",
            "同组进度比我快一截",
            "截止日期越近越想刷手机",
            "开会时一句话都没敢说",
            "有人路过工位就心慌",
            "堆着的活儿不知道先做哪件",
        ],
    },
    {
        key: "people",
        label: "人际",
        items: [
            "群里发完消息没人接话",
            "打招呼没被认出来，好尴尬",
            "他刚才那个表情是什么意思",
            "聚会散场还在想哪句说错了",
            "总觉得自己插不进话题",
            "朋友约我，其实只想宅着",
            "怕拒绝别人会被讨厌",
            "聊天记录翻来覆去地看",
        ],
    },
    {
        key: "love",
        label: "感情",
        items: [
            "消息回得慢，是不是我多想了",
            "纪念日他好像忘了",
            "吵架后谁都不肯先开口",
            "想说的喜欢卡在嘴边",
            "异地时差总对不上",
            "他随口一句我记了好久",
            "不确定这段关系往哪走",
            "总怕自己不够被喜欢",
        ],
    },
    {
        key: "family",
        label: "家庭",
        items: [
            "回家又被催着问近况",
            "和爸妈打电话三句就顶嘴",
            "回家带的礼物还没想好",
            "弟弟的事总落在我头上",
            "想解释又怕他们担心",
            "家里的群消息不敢点开",
            "每次吃饭都被拿来比较",
            "好想一个人待几天",
        ],
    },
    {
        key: "self",
        label: "自我内耗",
        items: [
            "明明没事却总担心出事",
            "事情还没开始就先想最坏",
            "睡前把今天重放一遍",
            "总觉得自己不够好",
            "选个外卖能纠结半小时",
            "刷到别人的生活就想叹气",
            "明明累了还硬撑着不睡",
            "一直在等一个完美的时机",
        ],
    },
];

/** 40 条预设烦恼（按组顺序铺平） */
export const WORRY_PRESETS: string[] = WORRY_GROUPS.flatMap((group) => group.items);

/** 封存反馈 */
export const SEAL_LINES: string[] = [
    "已经锁进柜子，交给今日值班的小家伙了。",
    "封存好了，这几天先不想它。",
    "柜门咔哒一声，烦恼暂时下线。",
];

/** 到期提醒 */
export const DUE_LINES: string[] = [
    "柜子里有件烦恼到期了，回来看看。",
    "到期啦，想撕掉还是再放三天？",
    "到期的烦恼在等你，不着急，慢慢来。",
];

/** 撕掉后的宠物反应（按宠物分） */
export const TEAR_PET_LINES: Record<WorryPetKey, string[]> = {
    cat: [
        "撕啦——纸屑归我扫，烦恼归风走。",
        "这一下干脆，本喵批准你轻松五分钟。",
    ],
    pig: [
        "哼哧哼哧，撕碎啦，今晚可以早点睡。",
        "碎得真彻底，剩下的交给风吧。",
    ],
    bear: [
        "撕下来就轻了，抱抱你。",
        "纸撕掉了，事也先放一放。",
    ],
};

/** 再存 3 天后的宠物反应（按宠物分） */
export const RESEAL_PET_LINES: Record<WorryPetKey, string[]> = {
    cat: [
        "行吧，再替你压三天箱底。",
        "本喵再守三天，到期记得来拿回去。",
    ],
    pig: [
        "又塞回柜子啦，三天后再说。",
        "先存着，说不定三天后就不算事了。",
    ],
    bear: [
        "好，再帮你保管三天。",
        "不急，三天后我还在。",
    ],
};

/** 柜子/状态文案 */
export const LOCKER_STATUS_LINES: string[] = [
    "柜子空空的，今天没什么要寄存的。",
    "脑子今天很安静，真好。",
    "有烦恼就来存一件，最多同时保管 3 件。",
    "小家伙在柜子旁打盹，等你来。",
    "到期的事会排在最上面。",
];

export const LOCKER_PET_KEYS: WorryPetKey[] = ["cat", "pig", "bear"];

export function isWorryPetKey(value: unknown): value is WorryPetKey {
    return value === "cat" || value === "pig" || value === "bear";
}
