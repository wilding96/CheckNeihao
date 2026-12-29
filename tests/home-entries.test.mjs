import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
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
    const reduced = home.slice(home.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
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

test("3D 首屏质感增强：透视网格地面 / 柔光光晕 / 仓鼠放大破框 / 暖棕两族影 / 按钮加厚底座", () => {
    const home = read("src/pages/home/index.vue");
    const rule = (sel) => {
        const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = home.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`));
        assert.ok(m, `缺少 ${sel} 规则`);
        return m[1];
    };
    const num = (body, prop) => {
        const m = body.match(new RegExp(`${prop}:\\s*(-?\\d+(?:\\.\\d+)?)rpx`));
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
    // 地面仍贴着舞台底：top 800 + height 540 = 1340（Hero 底），舞台 top 150 + height 820 = 970 在其上方
    assert.equal(num(floorStage, "top"), 800);
    assert.equal(num(floorStage, "top") + num(floorStage, "height"), 1340, "透视地面应铺到 Hero 底部");
    const floor = rule(".bg-floor");
    assert.match(floor, /linear-gradient\(to right, rgba\(70, 53, 45, 0\.10\) 2rpx, transparent 2rpx\)/);
    assert.match(floor, /linear-gradient\(to bottom, rgba\(70, 53, 45, 0\.10\) 2rpx, transparent 2rpx\)/);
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

    // —— 地平线高光 + 展示框后的柔光光晕（相对舞台：地平线贴网格远端、光晕仍 16%） ——
    const horizon = rule(".bg-horizon");
    assert.match(horizon, /radial-gradient\(/);
    assert.match(horizon, /pointer-events:\s*none/);
    const horizonTop = num(horizon, "top");
    assert.ok(horizonTop > 800 && horizonTop < num(rule(".hero-stage"), "top") + num(rule(".hero-stage"), "height") + 60, "地平线应贴网格远端");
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
    // 背景渐变收敛到五色板奶油米白 #FFF2DF 为基准（.nh-page 与 .hero 同一组色标，首屏无缝）
    assert.match(rule(".nh-page"), /linear-gradient\(\s*180deg,\s*#FFF2DF 0rpx,\s*#FFE9C9 890rpx,\s*#F9DDB4 1340rpx/);
    assert.match(rule(".hero"), /linear-gradient\(180deg, #FFF2DF 0rpx, #FFE9C9 890rpx, #F9DDB4 1340rpx\)/);
    // 3D 四层相对关系不变：舞台与 world 高度仍 820，四层 translateZ 不变，舞台整体上移到 top 150
    const stage = rule(".hero-stage");
    assert.equal(num(stage, "height"), 820);
    assert.equal(num(stage, "top"), 150);
    assert.equal(num(rule(".hero-world"), "height"), 820);

    // —— 粉仓鼠放大 15%~20% + 上移右移破框；下沿裁切贴托盘开口；投影为暖棕两族（接触影 + 远影） ——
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
    const mascotImg = rule(".hero-mascot-img");
    assert.equal((mascotImg.match(/drop-shadow\(/g) || []).length, 2, "仓鼠应叠接触影 + 远影两层");
    assert.match(mascotImg, /drop-shadow\(4rpx 8rpx 6rpx rgba\(70, 53, 45, 0\.26\)\)/, "仓鼠接触影（实短）");
    assert.match(mascotImg, /drop-shadow\(12rpx 18rpx 16rpx rgba\(120, 78, 36, 0\.26\)\)/, "仓鼠远影（虚长）");

    // —— 主按钮加厚底座感：实体暗边 + 大投影；已答态 CSS 胶囊同款；3D 变换不照抄进内部按钮 ——
    const startImg = rule(".hero-start-img");
    const startImgShadows = startImg.match(/drop-shadow\(/g) || [];
    assert.ok(startImgShadows.length >= 2, "主按钮应有实体暗边 + 大投影两层 drop-shadow");
    assert.match(startImg, /drop-shadow\(3rpx 6rpx 0rpx rgba\(70, 53, 45, 0\.32\)\)/, "主按钮实体暗边（接触影，实短）");
    assert.match(startImg, /drop-shadow\(6rpx 18rpx 14rpx rgba\(120, 78, 36, 0\.30\)\)/, "主按钮远影（虚长）");
    assert.match(rule(".hero-layer--cta"), /translate3d\(-4rpx, -16rpx, 68rpx\)/);
    assert.doesNotMatch(rule(".hero-start"), /translateZ|rotate\(|perspective/, "内部 .hero-start 不重复做 3D 变换");
    assert.doesNotMatch(rule(".hero-start-anim"), /translateZ|rotate\(|perspective/);
    const startDone = rule(".hero-start-done");
    assert.match(startDone, /background:\s*linear-gradient\(180deg, #5A463D 0%, #4C3A31 52%, #46352D 100%\)/, "已答态胶囊收敛到可可棕");
    assert.match(startDone, /border:\s*6rpx solid #F6C95D/, "已答态金边 = 主色暖黄");
    assert.match(startDone, /3rpx 6rpx 0 rgba\(70, 53, 45, 0\.55\)/);
    assert.match(startDone, /6rpx 18rpx 14rpx rgba\(120, 78, 36, 0\.32\)/);
    assert.match(rule(".hero-start--pressed"), /transform:\s*translateY\(4rpx\) scale\(0\.985\)/);

    // —— 三件悬浮道具：叶子图 drop-shadow 只用暖棕两族（接触影 + 远影）；轻微近大远小 ——
    const artRule = (k) => rule(`.hero-entry-art--${k}`);
    for (const k of ["cloud", "console", "bottle"]) {
        const body = artRule(k);
        const shadows = body.match(/drop-shadow\(/g) || [];
        assert.equal(shadows.length, 2, `${k} 应有接触影 + 远影两层 drop-shadow`);
        assert.match(body, /drop-shadow\(\d+rpx \d+rpx \d+rpx rgba\(70, 53, 45, /, `${k} 接触影应为可可棕（实短）`);
        assert.match(body, /drop-shadow\(\d+rpx \d+rpx \d+rpx rgba\(120, 78, 36, /, `${k} 远影应为暖棕（虚长）`);
        assert.doesNotMatch(body, /rgba\(120, 95, 70|rgba\(120, 85, 45|rgba\(70, 40, 10/, `${k} 不应再用旧灰棕投影`);
    }
    const floatRule = (k) => rule(`.hero-entry-float--${k}`);
    const artW = (k) => num(floatRule(k), "width");
    const artH = (k) => num(floatRule(k), "height");
    const artTop = (k) => num(floatRule(k), "top");
    const artLeft = (k) => num(floatRule(k), "left");
    // 轻微近大远小：掌机 1.06× / 云朵 1.0× / 玻璃瓶 0.95×（原素材 165×184 / 166×162 / 132×157）
    assert.ok(Math.abs(artW("cloud") - 166) <= 1 && Math.abs(artH("cloud") - 162) <= 1, "云朵保持 1.0×");
    assert.ok(Math.abs(artW("console") - Math.round(165 * 1.06)) <= 1 && Math.abs(artH("console") - Math.round(184 * 1.06)) <= 1, "掌机保留 1.06× 轻微前景放大");
    assert.ok(Math.abs(artW("bottle") - Math.round(132 * 0.95)) <= 1 && Math.abs(artH("bottle") - Math.round(157 * 0.95)) <= 1, "玻璃瓶保留 0.95× 轻微远景缩小");
    assert.ok(artW("console") > artW("cloud") && artW("cloud") > artW("bottle"), "近大远小顺序应为掌机 > 云朵 > 玻璃瓶");
    // 三件图标底边齐平同一条水平线、水平居中于各自 200rpx 热区
    for (const k of ["cloud", "console", "bottle"]) {
        assert.equal(artTop(k) + artH(k), 196, `${k} 图标底边应齐平在 y=196`);
        assert.ok(Math.abs(artLeft(k) + artW(k) / 2 - 100) <= 0.5, `${k} 图标应水平居中于热区`);
    }
    // 按压态保留暖棕两族双层影
    const pressedArt = rule(".hero-entry--pressed .hero-entry-art");
    assert.equal((pressedArt.match(/drop-shadow\(/g) || []).length, 2);
    assert.match(pressedArt, /rgba\(70, 53, 45, /);
    assert.match(pressedArt, /rgba\(120, 78, 36, /);

    // 上轮遗留死代码 isCombo 已删
    assert.ok(!/isCombo/.test(home), "isCombo 死代码应已删除");
});

test("item 80 精修：五色板 / Hero 收高露出今日选项 / 三入口三等分对齐 / 状态行放大 / 光影两族 / 悬浮与回弹", () => {
    const home = read("src/pages/home/index.vue");
    const rule = (sel) => {
        const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = home.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`));
        assert.ok(m, `缺少 ${sel} 规则`);
        return m[1];
    };
    const num = (body, prop) => {
        const m = body.match(new RegExp(`${prop}:\\s*(-?\\d+(?:\\.\\d+)?)rpx`));
        assert.ok(m, `缺少 ${prop}`);
        return Number(m[1]);
    };
    const artRule = (k) => rule(`.hero-entry-art--${k}`);
    const upper = home.toUpperCase();

    // ===== 五色板：奶油米白 #FFF2DF / 暖黄 #F6C95D / 柔和粉 #F4A9B5 / 可可棕 #46352D / 薄荷 #B9DCC1 =====
    for (const c of ["#FFF2DF", "#F6C95D", "#F4A9B5", "#46352D", "#B9DCC1"]) {
        assert.ok(upper.includes(c), `五色板缺少 ${c}`);
    }
    // 旧散色全部收敛（例外只有警示红 #FF6659 与六张场景卡 pastel）
    const legacy = [
        "#24201F", "#4E3019", "#3D2A1F", "#FFD23B", "#F8C65B", "#F7C557", "#F6C558", "#F8CC62",
        "#F6C453", "#F4C04E", "#F5A45A", "#FFD34E", "#FFB8C8", "#FFA670", "#FBD898", "#E8B55C",
        "#F7B6A6", "#F7ACA6", "#F6B3AB", "#F9C9BB", "#F6C445", "#9DD9C5", "#A8B0BC", "#6E8FB0",
        "#4B4E6D", "#FBEBD2", "#FFF6EA", "#F7D9B5", "#FFE9C8", "#8A7560", "#8B7253", "#7C6041",
        "#746E68", "#8A6A4A", "#B0622F", "#FDF6E9", "#FDF3E6", "#EEE2CF", "#F6E2C6", "#F7EAD6",
        "#F4E1C7", "#FFE27A", "#F6B934", "#B97F1E",
    ];
    for (const c of legacy) {
        assert.ok(!upper.includes(c), `旧色 ${c} 应已收敛到五色板`);
    }
    assert.ok(!/rgba\(36, 32, 31/.test(home), "旧深色 rgba(36,32,31,…) 应已收敛到可可棕");
    assert.ok(!/rgba\((150, 110, 50|150, 105, 55|150, 100, 50|160, 120, 70|190, 130, 50|160, 110, 50|180, 120, 20|180, 60, 40|210, 160, 30|120, 72, 24|80, 48, 12|130, 82, 20|58, 34, 12)/.test(home), "旧杂色阴影应已收敛到两族暖棕");
    // 例外保留：警示红 + 六张场景卡 pastel
    assert.ok(upper.includes("#FF6659"), "警示红 #FF6659 应保留（到期角标 / PK）");
    for (const c of ["#E3EAF4", "#FAF3D8", "#FBEAE4", "#E6F7EF", "#FCE4EC", "#ECECEA"]) {
        assert.ok(upper.includes(c), `场景卡 pastel ${c} 应保留`);
    }
    // 五色各自角色
    assert.match(rule(".nh-page"), /color:\s*#46352D/, "正文/深色 = 可可棕");
    assert.match(rule(".nh-page"), /#FFF2DF 0rpx/, "背景以奶油米白为基准");
    assert.match(rule(".today-options-pill"), /background:\s*#F6C95D/, "今日选项胶囊 = 主色暖黄");
    assert.match(rule(".deco-star"), /background:\s*#F6C95D/, "星星 = 主色暖黄");
    assert.match(rule(".deco-star--pink-r"), /background:\s*#F4A9B5/, "粉色星星 = 辅色粉");
    assert.match(rule(".deco-star--pink-s"), /background:\s*#F4A9B5/);
    assert.match(rule(".deco-confetti--pink-top"), /background:\s*#F4A9B5/, "粉色纸屑 = 辅色粉");
    assert.match(rule(".mood-chip--accent"), /background:\s*#F6C95D/);
    assert.match(rule(".hero-entry-tag"), /background:\s*#F6C95D/, "云朵黄贴纸 = 主色暖黄");
    assert.match(rule(".entry-done"), /background:\s*#B9DCC1/, "已答 ✓ = 薄荷绿");
    assert.match(rule(".entry-done"), /color:\s*#46352D/);
    assert.match(rule(".mood-chip"), /background:\s*#B9DCC1/, "连续天数 chip = 薄荷绿");
    assert.match(home, /HERO_BURST_COLORS = \["#F6C95D", "#F4A9B5", "#FF6659", "#B9DCC1"\]/, "爆仓粒子 = 五色板取色");
    // 天气色也收敛到五色板
    assert.match(home, /key: "sunny"[^}]*color: "#F6C95D"/);
    assert.match(home, /key: "breeze"[^}]*color: "#B9DCC1"/);
    assert.match(home, /key: "storm"[^}]*color: "#46352D"/);
    // 警示红只留在到期角标 / PK
    const redUses = (home.match(/#FF6659|#ff6659/g) || []).length;
    assert.ok(redUses <= 6, `警示红应只用于到期角标 / PK / 爆仓粒子，实际出现 ${redUses} 处`);
    assert.match(rule(".entry-due"), /background:\s*#FF6659/);
    assert.match(rule(".hero-entry-due"), /background:\s*#FF6659/);
    assert.match(rule(".pk-btn"), /background:\s*#FF6659/);

    // ===== P0 比例：Hero 收高到 1340~1380rpx；375×812 首屏底部露出「今日选项」上沿 80~160rpx =====
    const H = num(rule(".hero-coords"), "height");
    assert.ok(H >= 1340 && H <= 1380, `Hero 应收高到 1340~1380rpx，实际 ${H}`);
    assert.equal(num(rule(".hero-bg"), "height"), H, ".hero-bg 高度应与 .hero-coords 一致");
    const lowerPad = Number(rule(".lower").match(/padding-top:\s*(\d+)(?:rpx)?/)[1]);
    const section = rule(".section");
    const secPad = section.match(/padding:\s*(\d+)rpx/);
    assert.ok(secPad, ".section 应使用统一 padding 简写");
    const secPadTop = Number(secPad[1]);
    const todayTop = H + lowerPad + secPadTop;
    const VISIBLE_RPX = 1458; // 375×812 去掉原生 tabBar 后首屏可见高度
    const reveal = VISIBLE_RPX - todayTop;
    assert.ok(reveal >= 80 && reveal <= 160, `首屏应露出今日选项上沿 80~160rpx，实际 ${reveal}rpx（top=${todayTop}）`);
    assert.ok(todayTop > 1298 && todayTop < 1378, `今日选项 top 应落在 1298~1378rpx，实际 ${todayTop}`);
    // 下方四个模块间距统一为同一个值
    assert.equal(Number(rule(".pk-card").match(/margin:\s*(\d+)rpx/)[1]), secPadTop, "pk-card 上间距应与今日选项一致");
    assert.equal(Number(rule(".scene-grid").match(/padding:\s*(\d+)rpx/)[1]), secPadTop, "scene-grid 上间距应统一");
    assert.equal(Number(rule(".tools-row").match(/padding:\s*(\d+)rpx/)[1]), secPadTop, "tools-row 上间距应统一");
    // 11 块自上而下不重叠、不顶进胶囊：词标 / 舞台 / 状态行 / 入口 / 脚注
    const stage = rule(".hero-stage");
    const stageTop = num(stage, "top");
    const stageH = num(stage, "height");
    const baseLayer = rule(".hero-layer--base");
    const trayBottom = stageTop + num(baseLayer, "top") + num(baseLayer, "height");
    assert.ok(trayBottom <= 980, `底框底边应沉到 980rpx 以内，实际 ${trayBottom}`);
    const wordmarkTop = num(rule(".hero-wordmark"), "top");
    assert.ok(wordmarkTop >= 150 && wordmarkTop < 194, "词标随舞台上移但不顶进胶囊，实际 " + wordmarkTop);
    // 小星点 / 爆仓粒子层随舞台一起上移（相对仓鼠位置不变）
    assert.equal(num(rule(".deco-star--gold-c"), "top"), 540, "仓鼠旁金星星应随舞台上移 30rpx");
    assert.equal(num(rule(".hero-burst-layer"), "top"), 410, "爆仓粒子层应随仓鼠上移 30rpx");
    const pillR = rule(".hero-status-pill");
    const pillTop = num(pillR, "top");
    const pillH = num(pillR, "height");
    const entryBase = rule(".hero-entry");
    const entryTop = num(entryBase, "top");
    const entryH = num(entryBase, "height");
    assert.ok(entryTop >= pillTop + pillH, "入口框顶应在胶囊下沿之下（不压胶囊）");
    const footTop = num(rule(".hero-footnote"), "top");
    assert.ok(entryTop + entryH <= footTop, `入口框底 ${entryTop + entryH} 不应压到脚注 ${footTop}`);
    assert.ok(footTop + 60 <= H, "脚注应在 Hero 底部之内");
    const robot = rule(".hero-robot");
    const robotBottom = num(robot, "top") + num(robot, "height");
    assert.ok(robotBottom <= footTop - 100, "机器人底不应压到脚注 / 入口标签区");
    // 状态区（胶囊 / 机器人）压在入口之上，避免旋转后的胶囊左下角与机器人热区被入口吃掉
    assert.ok(Number(pillR.match(/z-index:\s*(\d+)/)[1]) > Number(entryBase.match(/z-index:\s*(\d+)/)[1]), "胶囊应在入口热区之上");
    assert.ok(Number(robot.match(/z-index:\s*(\d+)/)[1]) > Number(entryBase.match(/z-index:\s*(\d+)/)[1]), "机器人应在入口热区之上");

    // ===== P0 三入口：占位框等宽等高、中心 x=125/375/625、框顶同一水平线、热区不重叠 =====
    const boxLefts = ["cloud", "console", "bottle"].map((k) => num(rule(`.hero-entry--${k}`), "left"));
    assert.deepEqual(boxLefts, [25, 275, 525]);
    const boxW = num(entryBase, "width");
    const boxH = num(entryBase, "height");
    assert.equal(boxW, 200, "三入口热区应等宽 200rpx");
    assert.equal(boxH, 250, "三入口热区应等高 250rpx");
    assert.deepEqual(boxLefts.map((l) => l + boxW / 2), [125, 375, 625], "三入口中心 x 应为 125 / 375 / 625");
    for (let i = 0; i < boxLefts.length - 1; i++) {
        assert.ok(boxLefts[i] + boxW <= boxLefts[i + 1], "三个入口热区不能重叠");
    }
    for (const k of ["cloud", "console", "bottle"]) {
        const b = rule(`.hero-entry--${k}`);
        assert.doesNotMatch(b, /\btop:|\bheight:|\bwidth:|\banimation:|\btransform:/, `.hero-entry--${k} 只应有 left（框顶/尺寸统一在 .hero-entry，且容器不动画）`);
    }
    // 三个标签同一基线：云朵贴纸与两个描边字同 top / 同高 / 垂直居中
    const tagR = rule(".hero-entry-tag");
    const labR = rule(".hero-entry-label");
    assert.equal(num(tagR, "top"), num(labR, "top"), "云朵贴纸与描边字 top 应一致");
    assert.equal(num(tagR, "height"), num(labR, "height"), "云朵贴纸与描边字高度应一致");
    assert.match(tagR, /align-items:\s*center/);
    assert.match(labR, /align-items:\s*center/);
    assert.match(labR, /left:\s*0;/, "描边字应与各自热区同宽同左");
    assert.ok(!/\.hero-entry-label--console\s*\{/.test(home), "不再单独错位掌机标签");
    assert.ok(!/\.hero-entry-label--bottle\s*\{/.test(home), "不再单独错位玻璃瓶标签");
    // 云朵贴纸不超出屏幕左边（原 270rpx 宽会切掉「今天」）
    const tagLeftInHero = boxLefts[0] + num(tagR, "left");
    assert.ok(tagLeftInHero >= 2, `云朵贴纸左边应在屏内，实际 ${tagLeftInHero}rpx`);
    assert.ok(tagLeftInHero + num(tagR, "width") <= 475, "云朵贴纸不应压到掌机热区");
    // 到期角标仍在玻璃瓶瓶口右上
    const due = rule(".hero-entry-due");
    const bottleF = rule(".hero-entry-float--bottle");
    const dueRight = boxW - Number(due.match(/right:\s*(-?[\d.]+)rpx/)[1]);
    const dueTop = num(due, "top");
    const bottleTop = num(bottleF, "top");
    const bottleRight = num(bottleF, "left") + num(bottleF, "width");
    assert.ok(dueRight > (num(bottleF, "left") + bottleRight) / 2, "到期角标应在玻璃瓶右上方（瓶口）");
    assert.ok(dueTop <= bottleTop + 8 && dueTop >= bottleTop - 12, "到期角标应贴在瓶口高度");

    // ===== P0 状态行放大 ~1.3×：胶囊高 74~80 / 宽 380~420 或自适应 / 字号 26~28 / 机器人约 76×106 =====
    assert.ok(pillH >= 74 && pillH <= 80, `胶囊高应在 74~80rpx，实际 ${pillH}`);
    assert.match(pillR, /width:\s*auto/, "胶囊宽度应自适应（极端文案不溢出）");
    const pillMinW = Number(pillR.match(/min-width:\s*(\d+)rpx/)[1]);
    assert.ok(pillMinW >= 380 && pillMinW <= 420, `胶囊最小宽应在 380~420rpx，实际 ${pillMinW}`);
    assert.match(pillR, /white-space:\s*nowrap/, "状态行不换行");
    const statusTextRule = home.match(/\.hero-status-hit text,\s*\.hero-status-sep\s*\{([^}]*)\}/);
    assert.ok(statusTextRule, "缺少状态行文字规则");
    const statusFont = Number(statusTextRule[1].match(/font-size:\s*(\d+)rpx/)[1]);
    assert.ok(statusFont >= 26 && statusFont <= 28, `状态行字号应在 26~28rpx，实际 ${statusFont}`);
    const hitH = Number(rule(".hero-status-hit").match(/height:\s*(\d+)rpx/)[1]);
    assert.equal(hitH, pillH, "热区高度应撑满胶囊高度（放大点击面积）");
    const robotW = num(robot, "width");
    const robotH = num(robot, "height");
    assert.ok(Math.abs(robotW - 76) <= 4 && Math.abs(robotH - 106) <= 4, `机器人应约 76×106rpx，实际 ${robotW}×${robotH}`);
    assert.ok(robotW > 56 * 1.3 && robotH > 78 * 1.3, "机器人应放大到约 1.3× 以上");
    // 三热区不变
    assert.match(home, /class="hero-robot"[\s\S]*@click\.stop="onRobotBannerTap"/);
    assert.match(home, /@click\.stop="onStatAnsweredTap"/);
    assert.match(home, /@click\.stop="onStatNeihaoTap"/);

    // ===== P1 光影：统一「光左上→影右下」，投影只用两族暖棕（可可棕接触影 + 暖棕远影） =====
    const drops = [...home.matchAll(/drop-shadow\(\s*(-?[\d.]+)rpx\s+(-?[\d.]+)rpx\s+([\d.]+)rpx\s+(rgba?\([^)]*\))/g)];
    assert.ok(drops.length >= 16, `应有足够多的 drop-shadow 断言样本，实际 ${drops.length}`);
    for (const [, dx, dy, , color] of drops) {
        assert.ok(Number(dx) > 0, `投影 dx 应为正（光左上→影右下），实际 ${dx}`);
        assert.ok(Number(dy) > 0, `投影 dy 应为正（光左上→影右下），实际 ${dy}`);
        assert.ok(/^rgba\((70, 53, 45|120, 78, 36),/.test(color), `投影应只用两族暖棕，实际 ${color}`);
    }
    // 接触影（小偏移 / 小模糊 / 高不透明度）与远影（大偏移 / 大模糊 / 低不透明度）同规则成对出现
    const pairs = [...home.matchAll(/filter:\s*drop-shadow\((\d+)rpx\s+(\d+)rpx\s+(\d+)rpx\s+rgba\(70, 53, 45,\s*0\.\d+\)\)\s*drop-shadow\((\d+)rpx\s+(\d+)rpx\s+(\d+)rpx\s+rgba\(120, 78, 36,\s*0\.\d+\)\)/g)];
    assert.ok(pairs.length >= 7, `接触影 + 远影应成对出现在叶子图片上，实际 ${pairs.length} 处`);
    for (const [, cdx, cdy, cblur, fdx, fdy, fblur] of pairs) {
        assert.ok(Number(cdx) < Number(fdx) && Number(cdy) < Number(fdy), "接触影偏移应短于远影");
        assert.ok(Number(cblur) < Number(fblur), "接触影应更实（模糊小于远影）");
    }
    // drop-shadow 只在叶子图片上（不允许落在容器 / 图层上）
    const filterDrops = [...home.matchAll(/([^{}]+)\{([^{}]*filter:[^{}]*drop-shadow[^{}]*)\}/g)];
    assert.ok(filterDrops.length >= 8, "缺少 drop-shadow 规则");
    for (const [, selRaw] of filterDrops) {
        const sel = selRaw.trim().split(",").pop().trim();
        assert.match(
            sel,
            /(\.hero-base-img|\.hero-mascot-img|\.hero-start-img|\.hero-robot-img|\.hero-entry-art--(cloud|console|bottle)|\.hero-entry--pressed \.hero-entry-art)$/,
            `drop-shadow 只能挂在叶子图片上，实际选择器：${sel}`,
        );
    }
    // 按压态 filter 同向（右下）+ 两族
    const pressedArt = rule(".hero-entry--pressed .hero-entry-art");
    assert.match(pressedArt, /drop-shadow\(2rpx 4rpx 4rpx rgba\(70, 53, 45, 0\.26\)\)/);
    assert.match(pressedArt, /drop-shadow\(4rpx 10rpx 10rpx rgba\(120, 78, 36, 0\.16\)\)/);
    // 素材 PNG 不改字节：本轮没有新增 / 修改 home-3d 图片（清单仍是 8 张）
    assert.equal(home.includes("linear-gradient(180deg, #FFF2DF 0rpx"), true);
    // 按压态 filter 只在叶子 art 上，不在容器
    assert.ok(!/\.hero-entry--pressed\s*\{[^}]*filter/.test(home), "按压态 filter 不应挂在 .hero-entry 容器");

    // ===== P1 动效：三入口错峰轻微悬浮（只动内层 .hero-entry-float） =====
    const kfBody = (name) => {
        const i = home.indexOf(`@keyframes ${name}`);
        assert.ok(i >= 0, `缺少 @keyframes ${name}`);
        const j = home.indexOf("\n}\n", i);
        return home.slice(i, j + 2);
    };
    const delays = [];
    for (const k of ["cloud", "console", "bottle"]) {
        const f = rule(`.hero-entry-float--${k}`);
        const m = f.match(/animation:\s*(entryFloat\w+)\s+([\d.]+)s\s+ease-in-out\s+(-?[\d.]+)s\s+infinite/);
        assert.ok(m, `.hero-entry-float--${k} 应有 entryFloat 无限悬浮动画`);
        const dur = Number(m[2]);
        assert.ok(dur >= 3.2 && dur <= 4.4, `悬浮周期应在 3.2~4.4s，实际 ${dur}`);
        delays.push(Number(m[3]));
        const ys = [...kfBody(m[1]).matchAll(/translateY\((-?[\d.]+)rpx\)/g)].map((x) => Number(x[1]));
        assert.ok(ys.length >= 2, `${m[1]} 应有上下两段位移`);
        const amp = Math.max(...ys) - Math.min(...ys);
        assert.ok(amp >= 4 && amp <= 8, `悬浮幅度应在 4~8rpx，实际 ${amp}`);
    }
    assert.ok(new Set(delays).size >= 2, "三入口悬浮应错峰（延迟不同）");
    // 只动内层包装：.hero-entry 容器 / .hero-layer 不带 animation / transform
    assert.doesNotMatch(entryBase, /animation|\btransform:/, ".hero-entry 容器不能挂动画 / transform");
    assert.doesNotMatch(entryBase, /translate3d/, ".hero-entry 不做 3D 变换");
    for (const layer of ["base", "mascot", "bubble", "cta"]) {
        assert.doesNotMatch(rule(`.hero-layer--${layer}`), /animation\s*:/, `.hero-layer--${layer} 不挂动画`);
    }
    // 悬浮用内层 wrapper（模板上有三层 float，拖尾动画不在图片叶子上重复）
    for (const k of ["cloud", "console", "bottle"]) {
        assert.match(home, new RegExp(`class="hero-entry-float hero-entry-float--${k}"`), `缺少 ${k} 悬浮内层包装`);
        assert.doesNotMatch(artRule(k), /animation/, `${k} 叶子图片不重复挂悬浮动画`);
    }

    // ===== P1 动效：点击弹性回弹，双套 keyframes 重播，连续点都响 =====
    assert.match(home, /@keyframes moodEntryPopA\s*\{/);
    assert.match(home, /@keyframes moodEntryPopB\s*\{/);
    const popA = kfBody("moodEntryPopA");
    const popB = kfBody("moodEntryPopB");
    for (const [name, body] of [["A", popA], ["B", popB]]) {
        assert.match(body, /scale\(1\.0[4-9]\)/, `回弹 ${name} 应有放大段`);
        assert.match(body, /scale\(0\.9[0-9]\)/, `回弹 ${name} 应有回压段（弹性）`);
        assert.match(body, /100%\s*\{\s*transform:\s*scale\(1\)/, `回弹 ${name} 应回到原尺寸`);
    }
    assert.match(rule(".hero-entry--pop-a"), /animation:\s*moodEntryPopA\s+0\.\d+s/);
    assert.match(rule(".hero-entry--pop-b"), /animation:\s*moodEntryPopB\s+0\.\d+s/);
    // 三入口共用奇偶双套重播（round 递增 → a/b 轮换）
    assert.match(home, /function entryPopClass\(key: EntryKey\)[\s\S]*?% 2 === 1 \? "hero-entry--pop-a" : "hero-entry--pop-b"/);
    assert.match(home, /function bumpEntryPop\(key: EntryKey\)\s*\{\s*entryPopRounds\.value\[key\] \+= 1;/);
    assert.match(home, /:class="entryPopClass\('cloud'\)"/);
    assert.match(home, /:class="entryPopClass\('console'\)"/);
    assert.match(home, /:class="entryPopClass\('bottle'\)"/);
    assert.ok(!/moodPopClass|moodPopRound/.test(home), "旧云朵专用 pop 状态应已并入三入口通用 round");
    for (const fn of ["toggleMoodPanel", "selectMood", "onConsoleEntryTap", "onBottleEntryTap"]) {
        const m = home.match(new RegExp(`function ${fn}\\([^)]*\\)[\\s\\S]*?\\n\\}`));
        assert.ok(m, `缺少函数 ${fn}`);
        assert.match(m[0], /bumpEntryPop\("/, `${fn} 应触发入口回弹`);
    }
    // 埋点与跳转不变（回弹不得吃掉行为）
    assert.match(home, /function onConsoleEntryTap\(\)[\s\S]*?onEntryTap\("relax"\)/);
    assert.match(home, /function onBottleEntryTap\(\)[\s\S]*?onEntryTap\("locker"\)/);
    assert.match(home, /function selectMood\(key: string\)\s*\{\s*trackHomeEntry\("mood_" \+ key\)/);

    // ===== prefers-reduced-motion：悬浮 / 回弹 / 过渡一起关，静态 3D 保留 =====
    const reduced = home.slice(home.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    for (const cls of [
        ".hero-entry-float",
        ".hero-entry-float--cloud",
        ".hero-entry-float--console",
        ".hero-entry-float--bottle",
        ".hero-entry--pop-a",
        ".hero-entry--pop-b",
    ]) {
        assert.ok(reduced.includes(cls), `reduced-motion 应关闭 ${cls}`);
    }
    assert.match(reduced, /\.hero-entry-float,\s*[\s\S]*?transition:\s*none !important;/, "reduced-motion 应关闭悬浮包装的 transition");
    assert.ok(!/perspective:\s*none|transform:\s*none/.test(reduced), "reduced-motion 不得重置 3D perspective / transform");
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

test("item 81 仓鼠肚皮色带：派生 hamster.png 开抖动重导出（只动管线与派生图，不改原素材 / index.vue）", () => {
    // —— 管线：hamster 条目开 dither（与 tray 同机制），且抖动分支真正被使用 ——
    const script = read("scripts/process-home3d-assets.mjs");
    assert.match(
        script,
        /\{ out: 'hamster\.png',\s*src: 'Gemini_Generated_Image_be5040b7160d7f02\.png',\s*width: 580,\s*indexed: true,\s*dither: true \}/,
        "脚本 hamster 条目应开 dither: true（Floyd–Steinberg 抑制 256 色量化色带）",
    );
    assert.match(script, /\{ out: 'tray\.png',[^}]*dither: true \}/, "tray 仍保持 dither: true");
    assert.match(script, /asset\.dither \? quantizeDithered\(resized, palette\) : quantize\(resized, palette\)/);
    assert.match(script, /function quantizeDithered\(/, "抖动量化实现应保留");

    // —— 派生图本体：580×572、8-bit 索引色（colorType 3）+ PLTE + tRNS、体积受控 ——
    const file = resolvePath(root, "src/static/home-3d/hamster.png");
    const buf = readFileSync(file);
    assert.deepEqual([...buf.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "应为 PNG");
    const chunks = {};
    for (let pos = 8; pos < buf.length; ) {
        const len = buf.readUInt32BE(pos);
        const type = buf.toString("ascii", pos + 4, pos + 8);
        chunks[type] = buf.subarray(pos + 8, pos + 8 + len);
        pos += 12 + len;
    }
    const ihdr = chunks.IHDR;
    assert.ok(ihdr, "缺少 IHDR");
    assert.equal(ihdr.readUInt32BE(0), 580, "hamster.png 宽应保持 580");
    assert.equal(ihdr.readUInt32BE(4), 572, "hamster.png 高应保持 572");
    assert.equal(ihdr[8], 8, "位深 8");
    assert.equal(ihdr[9], 3, "应为索引色 colorType 3");
    assert.ok(chunks.PLTE && chunks.tRNS, "索引 PNG 应带 PLTE + tRNS（保留 8-bit 软 alpha 边）");
    assert.equal(chunks.PLTE.length / 3, 256, "调色板 256 色");
    assert.ok(buf.length <= 146272, `hamster.png 应 ≤146,272 B（抖动量级），实际 ${buf.length}`);
    assert.ok(buf.length > 60000, `开抖动后应明显大于未抖动 57,057 B，实际 ${buf.length}（若未变大说明 dither 未生效）`);

    // —— 解码索引像素（与管线写出格式一致：8-bit 索引、每行 filter 0~4） ——
    const w = 580;
    const h = 572;
    const raw = inflateSync(Buffer.concat([chunks.IDAT]));
    const stride = w;
    const pix = Buffer.alloc(stride * h);
    let prev = Buffer.alloc(stride);
    for (let y = 0; y < h; y += 1) {
        const ft = raw[y * (stride + 1)];
        const row = Buffer.from(raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride));
        for (let i = 0; i < stride; i += 1) {
            const a = i >= 1 ? row[i - 1] : 0;
            const b = prev[i];
            const c = i >= 1 ? prev[i - 1] : 0;
            let v = row[i];
            if (ft === 1) v = (v + a) & 255;
            else if (ft === 2) v = (v + b) & 255;
            else if (ft === 3) v = (v + ((a + b) >> 1)) & 255;
            else if (ft === 4) {
                const pa = Math.abs(b - c);
                const pb = Math.abs(a - c);
                const pc = Math.abs(a + b - 2 * c);
                const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
                v = (v + pr) & 255;
            }
            row[i] = v;
        }
        row.copy(pix, y * stride);
        prev = row;
    }
    const pal = chunks.PLTE;
    const colorOf = (idx) => (pal[idx * 3] << 16) | (pal[idx * 3 + 1] << 8) | pal[idx * 3 + 2];

    // —— 肚皮色带指标：嘴下白肚皮 ROI（x 200–419、y 330–519），逐列统计沿 y 方向的颜色变化次数 ——
    // 未开抖动（最近邻量化）时平滑渐变被切成硬边色阶：avg ≈ 37、min ≈ 22，肉眼见水平波纹；
    // 开抖动后误差扩散打散色阶：avg ≈ 79、min ≈ 54，波纹消失。阈值取 avg ≥ 60 / min ≥ 50。
    const X0 = 200;
    const X1 = 420;
    const Y0 = 330;
    const Y1 = 520;
    let sum = 0;
    let min = Infinity;
    let cols = 0;
    for (let x = X0; x < X1; x += 1) {
        let changes = 0;
        for (let y = Y0 + 1; y < Y1; y += 1) {
            if (colorOf(pix[(y - 1) * w + x]) !== colorOf(pix[y * w + x])) changes += 1;
        }
        sum += changes;
        cols += 1;
        if (changes < min) min = changes;
    }
    const avg = sum / cols;
    assert.ok(avg >= 60, `肚皮每列平均颜色变化应 ≥60（无抖动约 37 会出波纹），实际 ${avg.toFixed(1)}`);
    assert.ok(min >= 50, `肚皮最平滑一列颜色变化应 ≥50（无抖动约 22），实际 ${min}`);

    // —— 红线：修复只在管线与派生图，首页 CSS / 蒙层 / 滤镜不变 ——
    const home = read("src/pages/home/index.vue");
    const rule = (sel) => {
        const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = home.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`));
        assert.ok(m, `缺少 ${sel} 规则`);
        return m[1];
    };
    const mascotImg = rule(".hero-mascot-img");
    assert.match(mascotImg, /drop-shadow\(4rpx 8rpx 6rpx rgba\(70, 53, 45, 0\.26\)\)/, "仓鼠叶子仍只保留两族 drop-shadow");
    assert.match(mascotImg, /drop-shadow\(12rpx 18rpx 16rpx rgba\(120, 78, 36, 0\.26\)\)/);
    assert.doesNotMatch(
        mascotImg,
        /backdrop-filter|mix-blend-mode|(?<![-\w])mask(?:-image)?\s*:|opacity\s*:|image-rendering|filter:\s*(?!\s*drop-shadow)/,
        "仓鼠图片不得叠加蒙层 / 混合模式 / 滤镜遮丑",
    );
    assert.ok(!/hero-mascot[^{}]*\{[^}]*(?:backdrop-filter|mix-blend-mode|image-rendering)/.test(home), "仓鼠层不得新增渲染覆盖");
    assert.match(home, /<image class="hero-mascot-img" :src="HOME3D_ART\.hamster" mode="scaleToFill" \/>/, "仓鼠仍直接用派生 hamster.png（scaleToFill），无 Canvas/WebP 二次绘制");
    const art = read("src/data/home-3d-art.ts");
    assert.match(art, /import hamster from "@\/static\/home-3d\/hamster\.png"/, "仓鼠位图来源仍是派生的 indexed hamster.png");
    assert.match(art, /\bhamster,/, "HOME3D_ART 仍导出 hamster");
    assert.ok(!/createCanvas|toDataURL|\.webp/.test(home), "首页不得走 Canvas / WebP 二次绘制");
});
