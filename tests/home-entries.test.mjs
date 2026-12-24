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
    assert.match(home, /今日已打卡，去心情卡抽一张/);
    assert.match(home, /每天一张，收进你的展柜/);
    assert.match(home, /今日已打卡，明天再来/);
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
    assert.match(home, /START_BUTTON_DONE_SRC/);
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
        "stat-card--pressed",
        "robot-banner--pressed",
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
