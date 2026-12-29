import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve as resolvePath } from "node:path";

import {
    HOME_ENTRY_POOL,
    HOME_ENTRY_BATCH_SIZE,
    HOME_ENTRY_STORAGE_KEY,
    QUIZ_LAST_SCENE_STORAGE_KEY,
    normalizeEntryOffset,
    getEntryBatch,
    nextEntryOffset,
    loadHomeEntryOffset,
    saveHomeEntryOffset,
    pickRandomScene,
    loadLastQuizScene,
    saveLastQuizScene,
    pickNextQuizScene,
} from "../src/composables/use-home-entries.ts";

const root = resolvePath(import.meta.dirname, "..");
const read = (rel) => readFileSync(resolvePath(root, rel), "utf8");

let store = {};
let throwOnStorage = false;
globalThis.uni = {
    getStorageSync(key) {
        if (throwOnStorage) throw new Error("storage unavailable");
        return store[key];
    },
    setStorageSync(key, value) {
        if (throwOnStorage) throw new Error("storage unavailable");
        store[key] = value;
    },
    removeStorageSync(key) {
        delete store[key];
    },
};

test("候选池 10 个且互不重复，顺序为原 5 格 + 日历 + 心情卡 + 寄存柜 + 天气瓶 + 脑内弹窗", () => {
    assert.equal(HOME_ENTRY_POOL.length, 10);
    assert.equal(new Set(HOME_ENTRY_POOL).size, 10);
    assert.deepEqual([...HOME_ENTRY_POOL], [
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
    ]);
    assert.equal(HOME_ENTRY_BATCH_SIZE, 5);
});

test("首次/无存档 offset=0，批次等于设计稿原 5 格", () => {
    store = {};
    assert.equal(loadHomeEntryOffset(), 0);
    assert.deepEqual(getEntryBatch(0), ["daily", "relax", "fish", "quiz", "rank"]);
});

test("每批 5 格且批内不重复，连续换一批 10 次覆盖全部 10 个候选", () => {
    const seen = new Set();
    let offset = 0;
    for (let step = 0; step < 10; step += 1) {
        const batch = getEntryBatch(offset);
        assert.equal(batch.length, 5);
        assert.equal(new Set(batch).size, 5);
        batch.forEach((key) => seen.add(key));
        offset = nextEntryOffset(offset);
    }
    assert.deepEqual([...seen].sort(), [...HOME_ENTRY_POOL].sort());
    // 第 10 次换一批回到第一组
    assert.equal(offset, 0);
});

test("换一批按环形窗口滑动：offset 1 起为 relax→calendar，offset 3 起轮出寄存柜", () => {
    assert.deepEqual(getEntryBatch(1), ["relax", "fish", "quiz", "rank", "calendar"]);
    assert.deepEqual(getEntryBatch(2), ["fish", "quiz", "rank", "calendar", "mood"]);
    assert.deepEqual(getEntryBatch(3), ["quiz", "rank", "calendar", "mood", "locker"]);
    assert.deepEqual(getEntryBatch(4), ["rank", "calendar", "mood", "locker", "weatherjar"]);
    assert.deepEqual(getEntryBatch(5), ["calendar", "mood", "locker", "weatherjar", "popup"]);
    assert.deepEqual(getEntryBatch(6), ["mood", "locker", "weatherjar", "popup", "daily"]);
    assert.equal(nextEntryOffset(9), 0);
});

test("offset 归一：负数/超界/非数字/坏数据安全回退", () => {
    assert.equal(normalizeEntryOffset(7), 7);
    assert.equal(normalizeEntryOffset(10), 0);
    assert.equal(normalizeEntryOffset(-1), 9);
    assert.equal(normalizeEntryOffset(20), 0);
    assert.equal(normalizeEntryOffset("3"), 3);
    assert.equal(normalizeEntryOffset(NaN), 0);
    assert.equal(normalizeEntryOffset(Infinity), 0);
    assert.equal(normalizeEntryOffset("abc"), 0);
    assert.equal(normalizeEntryOffset(null), 0);
    assert.equal(normalizeEntryOffset(undefined), 0);
    assert.equal(normalizeEntryOffset({}), 0);
    assert.deepEqual(getEntryBatch(-1), getEntryBatch(9));
});

test("换一批偏移写入新存储键并可读回；坏数据回退 0", () => {
    store = {};
    const saved = saveHomeEntryOffset(3);
    assert.equal(saved, 3);
    assert.equal(store[HOME_ENTRY_STORAGE_KEY], 3);
    assert.equal(loadHomeEntryOffset(), 3);

    store = { [HOME_ENTRY_STORAGE_KEY]: "not-a-number" };
    assert.equal(loadHomeEntryOffset(), 0);
    store = { [HOME_ENTRY_STORAGE_KEY]: NaN };
    assert.equal(loadHomeEntryOffset(), 0);
    store = { [HOME_ENTRY_STORAGE_KEY]: { offset: 2 } };
    assert.equal(loadHomeEntryOffset(), 0);
    store = { [HOME_ENTRY_STORAGE_KEY]: 9 };
    assert.equal(loadHomeEntryOffset(), 9);
});

test("不按天重置：偏移不依赖日期", () => {
    store = {};
    saveHomeEntryOffset(4);
    assert.equal(loadHomeEntryOffset(), 4);
    assert.equal(loadHomeEntryOffset(), 4);
});

test("存储异常时不抛错，安全回退 0", () => {
    store = {};
    throwOnStorage = true;
    try {
        assert.equal(loadHomeEntryOffset(), 0);
        assert.equal(saveHomeEntryOffset(2), 2);
        assert.equal(loadLastQuizScene(), null);
    } finally {
        throwOnStorage = false;
    }
});

test("随机场景排除上一次，候选用完只剩一个时返回它", () => {
    const scenes = ["work", "study", "family", "life", "love"];
    assert.equal(pickRandomScene(scenes, "life", () => 0), "work");
    assert.equal(pickRandomScene(scenes, "work", () => 0), "study");
    // 0.999999 落在最后一个候选
    assert.equal(pickRandomScene(scenes, "love", () => 0.999999), "life");
    // 越界 rng 也被夹住
    assert.equal(pickRandomScene(scenes, "love", () => 5), "life");
    // 只有一个候选
    assert.equal(pickRandomScene(["work"], "work", () => 0.5), "work");
    // 空池
    assert.equal(pickRandomScene([], null, () => 0.5), "");
    // last 不在池里 = 正常 5 选 1
    assert.equal(pickRandomScene(scenes, "mix", () => 0), "work");
});

test("内耗小测多次随机连续两次不重复，并记住上次场景", () => {
    store = {};
    const scenes = ["work", "study", "family", "life", "love"];
    let last = null;
    for (let i = 0; i < 40; i += 1) {
        const picked = pickNextQuizScene(scenes);
        assert.ok(scenes.includes(picked));
        assert.notEqual(picked, last, `第 ${i + 1} 次与上次重复`);
        assert.equal(loadLastQuizScene(), picked);
        last = picked;
    }
    assert.ok(store[QUIZ_LAST_SCENE_STORAGE_KEY]);
    assert.ok(!("mix" in scenes));
});

test("上次场景坏数据/非法值不影响随机", () => {
    store = { [QUIZ_LAST_SCENE_STORAGE_KEY]: { bad: true } };
    assert.equal(loadLastQuizScene(), null);
    store = { [QUIZ_LAST_SCENE_STORAGE_KEY]: 123 };
    assert.equal(loadLastQuizScene(), null);
    saveLastQuizScene("study");
    assert.equal(loadLastQuizScene(), "study");
    // 上次场景不在当前池里时，仍能正常抽
    store[QUIZ_LAST_SCENE_STORAGE_KEY] = "gone";
    const picked = pickNextQuizScene(["work", "life"], () => 0);
    assert.equal(picked, "work");
});

test("首页接入：已答态文案 / 换一批持久化 / hover-class / 埋点事件", () => {
    const home = read("src/pages/home/index.vue");
    assert.match(home, /use-home-entries/);
    assert.match(home, /getEntryBatch/);
    assert.match(home, /loadHomeEntryOffset/);
    assert.match(home, /saveHomeEntryOffset/);
    assert.match(home, /pickNextQuizScene/);
    assert.match(home, /看今日诊断/);
    // 3D 首屏新文案：主按钮未答态使用 HOME3D_ART.startButton，已答态同款胶囊「看今日诊断」；
    // 云朵贴纸 / 掌机 / 玻璃瓶入口文案与情绪天气标签
    assert.match(home, /HOME3D_ART\.startButton/);
    assert.match(home, /hero-start-done/);
    assert.match(home, /解压释放/);
    assert.match(home, /情绪寄存/);
    assert.match(home, /今天 · \$\{weather\}｜连续 \$\{streak\.value\} 天/);
    assert.match(home, /未记录/);
    assert.match(home, /mode=fish/);
    assert.match(home, /switchTab/);
    assert.match(home, /\/pages\/mood-card\/index/);
    assert.match(home, /打卡 \$\{progress\}\/14 天解锁混题/);
    assert.match(home, /· 排行榜（当前/);
    assert.match(home, /ICON_RAINBOW_SQUARE_SRC/);
    assert.ok(
        readFileSync(
            resolvePath(root, "src/static/home-art/icon_rainbow_square.png"),
        ).length > 0,
        "缺少方版彩虹图标",
    );
    const rainbowPng = readFileSync(
        resolvePath(root, "src/static/home-art/icon_rainbow_square.png"),
    );
    assert.equal(rainbowPng.readUInt32BE(16), rainbowPng.readUInt32BE(20), "彩虹图标应为方版");
    assert.match(read("scripts/generate-home-rainbow-icon.mjs"), /icon_rainbow_square\.png/);
    // 3D 素材入口：新素材统一走 HOME3D_ART（src/data/home-3d-art.ts），不再引用旧 HOME_MARKS / ROBOT / START_BUTTON_DONE
    assert.match(home, /from "@\/data\/home-3d-art"/);
    assert.match(home, /HOME3D_ART\.tray/);
    assert.match(home, /HOME3D_ART\.hamster/);
    assert.match(home, /HOME3D_ART\.bubble|hero-bubble/);
    assert.match(home, /HOME3D_ART\.cloud/);
    assert.match(home, /HOME3D_ART\.console/);
    assert.match(home, /HOME3D_ART\.bottle/);
    assert.match(home, /HOME3D_ART\.robot/);
    assert.match(home, /HOME3D_ART\.wordmark/);
    assert.doesNotMatch(home, /START_BUTTON_DONE_SRC/);
    assert.match(home, /trackHomeEntry/);
    // 3 个新入口：标签 / 图标引用 / 跳转路径 / 到期徽标
    assert.match(home, /label: "寄存柜", icon: HOME_ICON\.locker/);
    assert.match(home, /label: "天气瓶", icon: HOME_ICON\.weatherjar/);
    assert.match(home, /label: "脑内弹窗", icon: HOME_ICON\.popup/);
    assert.match(home, /"\/pages\/locker\/index"/);
    assert.match(home, /"\/pages\/weather-jar\/index"/);
    assert.match(home, /"\/pages\/popup\/index"/);
    assert.match(home, /getDueWorryCount/);
    assert.match(home, /entry-due/);
    assert.match(home, /hover-class="today-option--pressed"/);
    const homeArt = read("src/data/home-art.ts");
    assert.match(homeArt, /icon_locker\.png/);
    assert.match(homeArt, /icon_weather_bottle\.png/);
    assert.match(homeArt, /icon_popup\.png/);
    assert.match(homeArt, /locker: iconLocker/);
    assert.match(homeArt, /weatherjar: iconWeatherBottle/);
    assert.match(homeArt, /popup: iconPopup/);
    for (const icon of ["icon_locker", "icon_weather_bottle", "icon_popup"]) {
        assert.ok(
            readFileSync(resolvePath(root, `src/static/home-art/${icon}.png`)).length > 0,
            `缺少 ${icon}.png`,
        );
    }
    assert.ok(home.includes('.entry-due'), "缺少 .entry-due 样式");
    assert.match(home, /hover-class=/, "缺少 hover-class");
    for (const cls of [
        "hero-start--pressed",
        "hero-mascot--pressed",
        "today-options-swap--pressed",
        "today-option--pressed",
        "hero-robot--pressed",
        "hero-status-hit--pressed",
        "hero-entry--pressed",
        "hero-next--pressed",
        "mood-option--pressed",
        "mood-reselect--pressed",
        "pk-btn--pressed",
        "pk-close--pressed",
        "scene-card--pressed",
        "tool--pressed",
    ]) {
        assert.ok(home.includes(`hover-class="${cls}"`), `缺少 hover-class="${cls}"`);
        assert.ok(home.includes(`.${cls}`), `缺少样式 .${cls}`);
    }
    // 埋点 entry 值齐全
    for (const entry of [
        "swap",
        "hero_start",
        "robot_banner",
        "stat_answered",
        "stat_neihao",
        "mix_locked",
        "tool_calendar",
        "tool_weekly",
        "mood_next_duty",
        "mood_reselect",
        '"scene_" + id',
        '"mood_" + key',
    ]) {
        assert.ok(home.includes(entry), `缺少埋点入口 ${entry}`);
    }
});

test("3D 首屏：perspective/preserve-3d 舞台、4 图层错层、2D 兜底、mood 弹层在 3D 容器外", () => {
    const home = read("src/pages/home/index.vue");
    // 舞台与 4 个绝对定位图层
    assert.match(home, /class="hero-stage"/);
    assert.match(home, /class="hero-world"/);
    for (const layer of ["base", "mascot", "bubble", "cta"]) {
        assert.match(home, new RegExp(`class="hero-layer hero-layer--${layer}"`));
    }
    const stageRule = home.match(/\.hero-stage\s*\{([^}]*)\}/);
    assert.ok(stageRule, "缺少 .hero-stage 规则");
    assert.match(stageRule[1], /perspective:\s*1200rpx/);
    assert.doesNotMatch(
        stageRule[1],
        /(?:^|[;\s])(transform|overflow|filter|opacity|isolation|mix-blend-mode|clip-path|mask|contain|backdrop-filter)\s*:/,
        ".hero-stage 不能带 grouping / transform 属性",
    );
    const worldRule = home.match(/\.hero-world\s*\{([^}]*)\}/);
    assert.ok(worldRule, "缺少 .hero-world 规则");
    assert.match(worldRule[1], /transform-style:\s*preserve-3d/);
    assert.doesNotMatch(
        worldRule[1],
        /(?:^|[;\s])(transform|overflow|filter|opacity|isolation|mix-blend-mode|clip-path|mask|contain|backdrop-filter)\s*:/,
        ".hero-world 不能带 grouping / transform 属性",
    );
    // translateZ 四档错开 + rotateX/rotateY
    for (const z of ["-24rpx", "24rpx", "46rpx", "68rpx"]) {
        assert.match(home, new RegExp(`translate3d\\([^)]*${z.replace("-", "\\-")}\\)`), `缺少 translateZ ${z}`);
    }
    assert.match(home, /rotateX\(/);
    assert.match(home, /rotateY\(/);
    // 每个图层先写 2D transform（兜底）再写 3D transform
    for (const layer of ["base", "mascot", "bubble", "cta"]) {
        const layerRule = home.match(new RegExp(`\\.hero-layer--${layer}\\s*\\{([^}]*)\\}`));
        assert.ok(layerRule, `缺少 .hero-layer--${layer}`);
        const body = layerRule[1];
        const t2d = body.search(/transform:\s*(?!translate3d)/);
        const t3d = body.search(/transform:\s*translate3d/);
        assert.ok(t2d >= 0 && t3d > t2d, `.hero-layer--${layer} 缺少 2D→3D 兜底顺序`);
    }
    // 阴影错开：底框 / 仓鼠 / 按钮用叶子 drop-shadow，气泡用 box-shadow
    assert.match(home, /\.hero-base-img\s*\{[^}]*filter:\s*drop-shadow/);
    assert.match(home, /\.hero-mascot-img\s*\{[^}]*filter:\s*drop-shadow/);
    assert.match(home, /\.hero-start-img\s*\{[^}]*filter:\s*drop-shadow/);
    assert.match(home, /\.hero-bubble\s*\{[^}]*box-shadow/);
    // 仓鼠层裁切；连击粒子层独立，不在带 drop-shadow 的仓鼠层内
    assert.match(home, /\.hero-mascot-clip\s*\{[^}]*clip-path:\s*polygon/);
    const mascotLayerBlock = home.slice(
        home.indexOf('class="hero-layer hero-layer--mascot"'),
        home.indexOf('class="hero-layer hero-layer--bubble"'),
    );
    assert.ok(!mascotLayerBlock.includes("hero-burst-layer"), "连击粒子层不应放进带 drop-shadow 的仓鼠层");
    assert.match(home, /class="hero-burst-layer"/);
    // perspective 不在 .nh-page / .hero 上；fixed 情绪天气弹层挂 .nh-page 直属、位于舞台之外
    const pageRule = home.match(/\.nh-page\s*\{([^}]*)\}/);
    assert.ok(pageRule && !/perspective/.test(pageRule[1]), ".nh-page 不能设 perspective");
    const heroRule = home.match(/\.hero\s*\{([^}]*)\}/);
    assert.ok(heroRule && !/perspective|overflow/.test(heroRule[1]), ".hero 不能设 perspective / overflow");
    const moodHook = home.indexOf("        </view>\n\n        <!-- ========== 情绪天气浮层");
    const moodPanelIdx = home.indexOf('class="mood-panel"');
    assert.ok(moodHook > 0 && moodPanelIdx > moodHook, "情绪天气浮层应在舞台 / .nh-page 内容之后");
    assert.match(home, /\.mood-panel\s*\{[^}]*position:\s*fixed/);
    assert.ok(!/\.mood-fab/.test(home), "旧 FAB 样式应已移除");
    // reduced-motion：关动画但保留静态 3D（不把 perspective / transform 重置为 none）
    const reduced = home.slice(home.indexOf("@media (prefers-reduced-motion: reduce)"));
    assert.match(reduced, /\.hero-mascot-anim/);
    assert.match(reduced, /\.hero-burst-layer\s*\{\s*display:\s*none/);
    assert.ok(!/perspective:\s*none|transform:\s*none/.test(reduced));
    // 状态行三热区 / 戳一戳 / 气泡 / 三入口
    assert.match(home, /class="hero-robot"[\s\S]*@click\.stop="onRobotBannerTap"/);
    assert.match(home, /@click\.stop="onStatAnsweredTap"/);
    assert.match(home, /@click\.stop="onStatNeihaoTap"/);
    assert.match(home, /@click\.stop="pokeLead"/);
    assert.match(home, /\{\{\s*speechText\s*\}\}/);
    assert.match(home, /class="hero-entry hero-entry--cloud mood-zone"/);
    assert.match(home, /@click="onConsoleEntryTap"/);
    assert.match(home, /@click="onBottleEntryTap"/);
    assert.match(home, /class="hero-entry-due"/);
    assert.match(home, /function onConsoleEntryTap\(\)[\s\S]*?onEntryTap\("relax"\)/);
    assert.match(home, /function onBottleEntryTap\(\)[\s\S]*?onEntryTap\("locker"\)/);
    // 3D 素材文件齐备且非空
    for (const f of ["tray", "hamster", "start-button", "cloud", "console", "bottle", "robot", "wordmark"]) {
        assert.ok(
            readFileSync(resolvePath(root, `src/static/home-3d/${f}.png`)).length > 0,
            `缺少 home-3d/${f}.png`,
        );
    }
});

test("3D 首屏质感增强：透视网格地面 / 柔光光晕 / 仓鼠放大破框 / 双层暖棕影 / 按钮加厚底座", () => {
    const home = read("src/pages/home/index.vue");
    const rule = (sel) => {
        const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = home.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
        assert.ok(m, `缺少 ${sel} 规则`);
        return m[1];
    };
    const num = (body, prop) => {
        const m = body.match(new RegExp(`${prop}:\\s*(-?\\d+)rpx`));
        assert.ok(m, `缺少 ${prop}`);
        return Number(m[1]);
    };

    // —— 透视网格地面：在 .hero-bg 内、.hero-stage 之外（2D 装饰层），旧斜菱形网已移除 ——
    const bgIdx = home.indexOf('class="hero-bg"');
    const floorStageIdx = home.indexOf('class="bg-floor-stage"');
    const floorIdx = home.indexOf('class="bg-floor"');
    const horizonIdx = home.indexOf('class="bg-horizon"');
    const glowIdx = home.indexOf('class="stage-glow"');
    const stageIdx = home.indexOf('class="hero-stage"');
    assert.ok(stageIdx > 0, "缺少 .hero-stage");
    assert.ok(bgIdx > 0 && floorStageIdx > bgIdx, "透视地面外层应在 .hero-bg 内");
    assert.ok(floorIdx > floorStageIdx && floorIdx < stageIdx, ".bg-floor 应在 .hero-stage 之外（之前）");
    assert.ok(horizonIdx > floorIdx && horizonIdx < stageIdx, "地平线高光应在 .hero-bg 内、舞台之外");
    assert.ok(glowIdx > bgIdx && glowIdx < stageIdx, "柔光光晕应在 .hero-bg 内、舞台之外");
    assert.ok(!home.includes("hero-floor"), "旧斜菱形网格 .hero-floor 应已移除");
    assert.ok(!home.includes("repeating-linear-gradient"), "旧 repeating 斜向网格应已移除");
    const floorStage = rule(".bg-floor-stage");
    assert.match(floorStage, /overflow:\s*hidden/);
    assert.match(floorStage, /pointer-events:\s*none/);
    assert.match(floorStage, /perspective:\s*600rpx/);
    assert.match(floorStage, /perspective-origin:\s*50%\s+0rpx/);
    assert.match(floorStage, /-webkit-mask-image:\s*radial-gradient\(/);
    assert.match(floorStage, /[^-]mask-image:\s*radial-gradient\(/);
    const floor = rule(".bg-floor");
    assert.match(floor, /linear-gradient\(to right, rgba\(168, 118, 62, 0\.14\) 2rpx, transparent 2rpx\)/);
    assert.match(floor, /linear-gradient\(to bottom, rgba\(168, 118, 62, 0\.14\) 2rpx, transparent 2rpx\)/);
    assert.match(floor, /background-size:\s*72rpx 72rpx/);
    assert.match(floor, /transform:\s*rotateX\(62deg\)/);
    assert.match(floor, /transform-origin:\s*bottom center/);
    assert.match(floor, /[^-]mask-image:\s*radial-gradient\(ellipse 65% 85% at 50% 85%, #000 35%, transparent 90%\)/);
    assert.match(floor, /pointer-events:\s*none/);
    // 网格地面不进入 3D 舞台：不是 .hero-world 的后代
    assert.ok(floorIdx < home.indexOf('class="hero-world"'), "网格地面不能放进 3D 舞台");
    // mask 完全不支持时退化：隐藏地面，避免露出硬边矩形
    assert.match(
        home,
        /@supports not \(\(-webkit-mask-image:[\s\S]*?\)\s*\{\s*\.bg-floor-stage\s*\{\s*display:\s*none/,
        "缺少 mask 不支持时的退化",
    );

    // —— 地平线高光 + 展示框后的柔光光晕 ——
    const horizon = rule(".bg-horizon");
    assert.match(horizon, /radial-gradient\(/);
    assert.match(horizon, /pointer-events:\s*none/);
    const glow = rule(".stage-glow");
    assert.match(glow, /width:\s*680rpx/);
    assert.match(glow, /height:\s*680rpx/);
    assert.match(glow, /top:\s*16%/);
    assert.match(glow, /left:\s*50%/);
    assert.match(glow, /translateX\(-50%\)/);
    assert.match(
        glow,
        /radial-gradient\(\s*circle,\s*rgba\(255, 255, 255, 0\.72\) 0%,\s*rgba\(255, 232, 185, 0\.35\) 45%,\s*transparent 72%\s*\)/,
    );
    assert.match(glow, /filter:\s*blur\(20rpx\)/);
    assert.match(glow, /pointer-events:\s*none/);
    // 背景渐变 #fff6ea → #ffe9c8 → #f7d9b5（.nh-page 与 .hero 同一组色标，首屏无缝）
    assert.match(rule(".nh-page"), /linear-gradient\(\s*180deg,\s*#fff6ea 0rpx,\s*#ffe9c8 890rpx,\s*#f7d9b5 1466rpx/);
    assert.match(rule(".hero"), /linear-gradient\(180deg, #fff6ea 0rpx, #ffe9c8 890rpx, #f7d9b5 1466rpx\)/);

    // —— 粉仓鼠放大 15%~20% + 上移右移破框；下沿裁切重算贴托盘开口；投影改暖棕深投影 ——
    const mascot = rule(".hero-layer--mascot");
    const mW = num(mascot, "width");
    const mH = num(mascot, "height");
    const mLeft = num(mascot, "left");
    const mTop = num(mascot, "top");
    assert.ok(mW >= 450 && mW <= 470, `仓鼠宽应放大到 450~470rpx，实际 ${mW}`);
    assert.ok(mW >= 392 * 1.15 && mW <= 392 * 1.2, `仓鼠宽应放大 15%~20%，实际 ${mW}`);
    assert.ok(mH >= 387 * 1.15 && mH <= 387 * 1.2, `仓鼠高应放大 15%~20%，实际 ${mH}`);
    // 位置略右移、上移：以旧框中心（left 159 / top 282，392×387）为基准比较中心点
    assert.ok(mLeft + mW / 2 > 159 + 392 / 2, "仓鼠中心应右移");
    assert.ok(mTop + mH / 2 < 282 + 387 / 2, "仓鼠中心应上移");
    assert.ok(mTop < 282, "仓鼠顶边应上移（耳朵更靠上）");
    assert.doesNotMatch(
        mascot,
        /(?:^|[;\s])(filter|opacity|overflow|isolation|mix-blend-mode|clip-path|mask|contain|backdrop-filter)\s*:/,
        "仓鼠层不能新增 grouping 属性",
    );
    const clipMatch = rule(".hero-mascot-clip").match(/clip-path:\s*polygon\(([^)]*)\)/);
    assert.ok(clipMatch, "缺少仓鼠裁切 polygon");
    const pts = clipMatch[1]
        .split(",")
        .map((s) => s.trim().split(/\s+/).map((v) => Number(v.replace("%", ""))));
    assert.equal(pts.length, 4);
    assert.deepEqual(pts[0], [0, 0]);
    assert.deepEqual(pts[1], [100, 0]);
    assert.equal(pts[2][0], 100);
    assert.equal(pts[3][0], 0);
    assert.ok(pts[3][1] > pts[2][1], "裁切下沿应左低右高，贴合托盘开口斜线");
    assert.ok(pts[2][1] > 60 && pts[3][1] < 96, "裁切下沿应贴住开口、不悬空露底");
    assert.match(
        rule(".hero-mascot-img"),
        /filter:\s*drop-shadow\(12rpx 18rpx 16rpx rgba\(130, 82, 20, 0\.28\)\)/,
    );

    // —— 主按钮加厚底座感：实体暗边 + 大投影；已答态 CSS 胶囊同款；3D 变换不照抄进内部按钮 ——
    const startImg = rule(".hero-start-img");
    const startImgShadows = startImg.match(/drop-shadow\(/g) || [];
    assert.ok(startImgShadows.length >= 2, "主按钮应有实体暗边 + 大投影两层 drop-shadow");
    assert.match(startImg, /drop-shadow\(0rpx 6rpx 0 rgba\(80, 48, 12, 0\.32\)\)/);
    assert.match(startImg, /drop-shadow\(0rpx 18rpx 14rpx rgba\(80, 48, 12, 0\.36\)\)/);
    assert.match(rule(".hero-layer--cta"), /translate3d\(-4rpx, -16rpx, 68rpx\)/);
    assert.doesNotMatch(rule(".hero-start"), /translateZ|rotate\(|perspective/, "内部 .hero-start 不重复做 3D 变换");
    assert.doesNotMatch(rule(".hero-start-anim"), /translateZ|rotate\(|perspective/);
    const startDone = rule(".hero-start-done");
    assert.match(startDone, /0 6rpx 0 rgba\(58, 34, 12, 0\.6\)/);
    assert.match(startDone, /0 18rpx 14rpx rgba\(80, 48, 12, 0\.35\)/);
    assert.match(rule(".hero-start--pressed"), /transform:\s*translateY\(4rpx\) scale\(0\.985\)/);

    // —— 三件悬浮道具：统一暖棕双层 drop-shadow + 近大远小（掌机前景 > 云朵中景 > 玻璃瓶远景） ——
    const artRule = (k) => rule(`.hero-entry-art--${k}`);
    for (const k of ["cloud", "console", "bottle"]) {
        const body = artRule(k);
        const shadows = body.match(/drop-shadow\(/g) || [];
        assert.ok(shadows.length >= 2, `${k} 应有双层暖棕 drop-shadow`);
        assert.match(body, /rgba\(120, 78, 36,/, `${k} 投影应为暖棕色`);
        assert.doesNotMatch(body, /rgba\(120, 95, 70|rgba\(120, 85, 45/, `${k} 不应再用旧灰棕投影`);
    }
    const artW = (k) => num(artRule(k), "width");
    const artH = (k) => num(artRule(k), "height");
    const artTop = (k) => num(artRule(k), "top");
    assert.ok(Math.abs(artW("cloud") - 166) <= 1 && Math.abs(artH("cloud") - 162) <= 1, "云朵保持 1.0×");
    assert.ok(
        artW("console") >= Math.round(165 * 1.12) - 1 && artH("console") >= Math.round(184 * 1.12) - 1,
        "掌机应放大到 1.12×",
    );
    assert.ok(
        artW("bottle") <= Math.round(132 * 0.92) + 1 && artH("bottle") <= Math.round(157 * 0.92) + 1,
        "玻璃瓶应缩小到 0.92×",
    );
    assert.ok(artW("console") > artW("cloud") && artW("cloud") > artW("bottle"), "近大远小顺序应为掌机 > 云朵 > 玻璃瓶");
    assert.ok(artTop("cloud") < 20, "云朵应略靠上");
    assert.ok(artTop("bottle") < 10, "玻璃瓶应略靠上");
    assert.ok(artTop("console") > 37, "掌机应稍靠下");
    assert.match(artRule("cloud"), /drop-shadow\(0rpx 36rpx 32rpx rgba\(120, 78, 36, 0\.10\)\)/, "云朵投影应拉长更虚");
    assert.match(artRule("console"), /drop-shadow\(0rpx 10rpx 8rpx rgba\(120, 78, 36, 0\.22\)\)/, "掌机投影应更实更短");
    // 标签随动（仍在各自 .hero-entry 热区内）
    assert.match(rule(".hero-entry-label--console"), /top:\s*240rpx/);
    assert.match(rule(".hero-entry-label--bottle"), /top:\s*160rpx/);
    // 按压态保留双层影
    const pressedArt = rule(".hero-entry--pressed .hero-entry-art");
    assert.equal((pressedArt.match(/drop-shadow\(/g) || []).length, 2);

    // 上轮遗留死代码 isCombo 已删
    assert.ok(!/isCombo/.test(home), "isCombo 死代码应已删除");
});

test("释放页接入 mode=fish：顶栏 tag 与默认摸狗狗", () => {
    const release = read("src/pages/release/index.vue");
    assert.match(release, /onLoad/);
    assert.match(release, /摸鱼模式/);
    assert.match(release, /mode === "fish"/);
    assert.match(release, /selectedMech\.value = "puppy"/);
    assert.match(release, /纯属解压/);
    assert.match(release, /:tag="navTag"/);
    assert.match(release, /已默认选好摸狗狗，点「开始释放」直接开摸/);
});

test("use-analytics 注册 home_entry_click 与 trackHomeEntry", () => {
    const analytics = read("src/composables/use-analytics.ts");
    assert.match(analytics, /"home_entry_click"/);
    assert.match(analytics, /function trackHomeEntry/);
    assert.match(analytics, /track\("home_entry_click", \{ \.\.\.\(data \?\? \{\}\), entry \}\)/);
    assert.match(analytics, /trackHomeEntry,/);
});
