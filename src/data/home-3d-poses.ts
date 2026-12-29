/**
 * home-3d-poses — 首页 3D 仓鼠「状态表情系统」数据与映射
 *
 * 15 张神态/动作来自 F:/我的南京/素材/1229（只读），由 scripts/process-home3d-poses.mjs 处理成
 * 580×572 抖动画布索引 PNG（cloud-assets/home3d-poses/<key>.png，与本地 hamster.png 同几何，
 * 不入小程序包），托管在云存储 home-3d/poses/<key>.png。
 * 首页按需 wx.cloud.downloadFile 并持久缓存到 USER_DATA_PATH，离线/失败回退本地 HOME3D_ART.hamster。
 *
 * 展示优先级（首页 mascotPoseKey）：戳一戳临时态（与 pokeLine 同生命周期 1.6s，含连击 4 档）
 *   > 当天情绪天气 > 今日已答态 > 本地默认 hamster.png。
 */

export type Home3DPoseKey =
    | "hop"
    | "back"
    | "magnifier"
    | "sit-wave"
    | "grumpy"
    | "shock"
    | "doze"
    | "wink"
    | "seeds"
    | "hopeful"
    | "dizzy"
    | "gasp"
    | "content"
    | "cheer"
    | "hooray";

export type MoodWeatherPoseKey = "sunny" | "breeze" | "cloudy" | "rain" | "storm";

/** 全部 15 个表情 key（与脚本 POSES 表、云存储 home-3d/poses/<key>.png 一一对应） */
export const HOME3D_POSE_KEYS: Home3DPoseKey[] = [
    "hop",
    "back",
    "magnifier",
    "sit-wave",
    "grumpy",
    "shock",
    "doze",
    "wink",
    "seeds",
    "hopeful",
    "dizzy",
    "gasp",
    "content",
    "cheer",
    "hooray",
];

/** 云存储 fileID（环境 neihao-1-d2g9o2uhpf8b734cb，bucket 取自 tcb storage url 的 host） */
export const HOME3D_POSE_FILE_ID: Record<Home3DPoseKey, string> = {
    hop: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/hop.png",
    back: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/back.png",
    magnifier: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/magnifier.png",
    "sit-wave": "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/sit-wave.png",
    grumpy: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/grumpy.png",
    shock: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/shock.png",
    doze: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/doze.png",
    wink: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/wink.png",
    seeds: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/seeds.png",
    hopeful: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/hopeful.png",
    dizzy: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/dizzy.png",
    gasp: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/gasp.png",
    content: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/content.png",
    cheer: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/cheer.png",
    hooray: "cloud://neihao-1-d2g9o2uhpf8b734cb.6e65-neihao-1-d2g9o2uhpf8b734cb-1511164789/home-3d/poses/hooray.png",
};

/** 预取顺序：先 5 张情绪天气（选完心情立刻要）+ 已答放大镜，再戳句/连击，低并发后台补齐 */
export const HOME3D_POSE_PREFETCH_ORDER: Home3DPoseKey[] = [
    "cheer",
    "wink",
    "hopeful",
    "content",
    "gasp",
    "magnifier",
    "hooray",
    "hop",
    "dizzy",
    "sit-wave",
    "back",
    "grumpy",
    "doze",
    "shock",
    "seeds",
];

/** 情绪天气 → 表情（晴朗举拳耶 / 微风吐舌眨眼 / 阴天乖巧期待 / 小雨闭眼抱臂 / 暴雨捂嘴躲雨） */
export const MOOD_POSE: Record<MoodWeatherPoseKey, Home3DPoseKey> = {
    sunny: "cheer",
    breeze: "wink",
    cloudy: "hopeful",
    rain: "content",
    storm: "gasp",
};

/** 戳一戳 7 句 → 表情（与首页 POKE_LINES 逐句一一对应） */
export const POKE_POSE: Home3DPoseKey[] = ["hooray", "hop", "dizzy", "sit-wave", "back", "grumpy", "doze"];

/** 连击档位 → 表情（与首页 COMBO_LINES ×5/×7/×9/×12 一一对应；×12 与爆仓粒子同屏） */
export const COMBO_POSE: Record<5 | 7 | 9 | 12, Home3DPoseKey> = {
    5: "shock",
    7: "grumpy",
    9: "dizzy",
    12: "seeds",
};

/** 今日已答（无心情 / 无戳时）→ 举放大镜「看今日诊断」 */
export const ANSWERED_POSE: Home3DPoseKey = "magnifier";
