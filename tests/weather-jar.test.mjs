import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { extname, resolve as resolvePath } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolvePath(import.meta.dirname, "..");

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (!specifier.startsWith("@/")) {
            return nextResolve(specifier, context);
        }
        const target = resolvePath(root, "src", specifier.slice(2));
        const url = pathToFileURL(
            extname(target) ? target : `${target}.ts`,
        ).href;
        return nextResolve(url, context);
    },
});

const {
    WEATHER_JAR_STORAGE_KEY,
    defaultWeatherJarState,
    getWeatherJarSummary,
    jarDateKey,
    loadWeatherJarState,
    normalizeWeatherJarState,
    recordShake,
} = await import("../src/composables/use-weather-jar.ts");
const {
    EMPTY_JAR_TEXT,
    SHAKE_REACTIONS,
    WEEKLY_BASE_LINES,
    WEEKLY_DOMINANT_LINES,
    WEATHER_JAR_LABELS,
    WEATHER_JAR_ORDER,
    buildWeeklyEcho,
    getWeeklyBaseLine,
    pickShakeGroup,
} = await import("../src/data/weather-jar.ts");

const WEATHER_KEY = "neihao_mood_weather_v1";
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

const NOW = new Date(2026, 11, 24, 12, 0, 0); // 2026-12-24 本地

test("近 7 天窗口：D-6..D0（含今天）恰好 7 格，按本地日期", () => {
    const records = {
        "2026-12-17": "sunny", // 窗口外
        "2026-12-18": "sunny",
        "2026-12-20": "rain",
        "2026-12-24": "cloudy",
        "2026-12-25": "storm", // 未来，窗口外
    };
    const summary = getWeatherJarSummary(NOW, records);
    assert.deepEqual(
        summary.days.map((d) => d.dateKey),
        [
            "2026-12-18",
            "2026-12-19",
            "2026-12-20",
            "2026-12-21",
            "2026-12-22",
            "2026-12-23",
            "2026-12-24",
        ],
    );
    assert.deepEqual(
        summary.days.map((d) => d.moodKey),
        ["sunny", null, "rain", null, null, null, "cloudy"],
    );
    assert.equal(summary.recordedDays, 3);
    assert.deepEqual(summary.counts, { sunny: 1, breeze: 0, cloudy: 1, rain: 1, storm: 0 });
    assert.equal(summary.dominant, "sunny"); // 并列按 sunny→... 顺序取先
    assert.equal(jarDateKey(NOW), "2026-12-24");
});

test("空记录：7 格全空、recordedDays=0、dominant=null、回响/摇瓶走空瓶", () => {
    const summary = getWeatherJarSummary(NOW, {});
    assert.equal(summary.days.length, 7);
    assert.ok(summary.days.every((d) => d.moodKey === null));
    assert.equal(summary.recordedDays, 0);
    assert.equal(summary.dominant, null);
    assert.deepEqual(summary.counts, { sunny: 0, breeze: 0, cloudy: 0, rain: 0, storm: 0 });
    assert.equal(buildWeeklyEcho(summary.recordedDays, summary.dominant), WEEKLY_BASE_LINES.none);
    assert.equal(getWeeklyBaseLine(0), WEEKLY_BASE_LINES.none);
    assert.equal(pickShakeGroup(null, 0), "empty");
    assert.equal(EMPTY_JAR_TEXT, "瓶子还空着");
});

test("跨月/跨年边界：窗口按本地自然日回退", () => {
    const newYear = new Date(2027, 0, 2, 8);
    const summary = getWeatherJarSummary(newYear, {
        "2026-12-26": "sunny", // 窗口外（D-7）
        "2026-12-27": "breeze",
        "2026-12-31": "storm",
        "2027-01-01": "sunny",
        "2027-01-02": "rain",
    });
    assert.deepEqual(
        summary.days.map((d) => d.dateKey),
        [
            "2026-12-27",
            "2026-12-28",
            "2026-12-29",
            "2026-12-30",
            "2026-12-31",
            "2027-01-01",
            "2027-01-02",
        ],
    );
    assert.equal(summary.recordedDays, 4);
    assert.deepEqual(summary.counts, { sunny: 1, breeze: 1, cloudy: 0, rain: 1, storm: 1 });
    assert.equal(summary.dominant, "sunny");
    // 跨月
    const crossMonth = getWeatherJarSummary(new Date(2026, 2, 2), {
        "2026-02-24": "cloudy",
        "2026-02-28": "breeze",
        "2026-03-02": "breeze",
    });
    assert.deepEqual(
        crossMonth.days.map((d) => d.dateKey),
        ["2026-02-24", "2026-02-25", "2026-02-26", "2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02"],
    );
    assert.equal(crossMonth.dominant, "breeze");
    assert.equal(crossMonth.recordedDays, 3);
});

test("主天气并列：按 sunny→breeze→cloudy→rain→storm 顺序取先", () => {
    const tie1 = getWeatherJarSummary(NOW, {
        "2026-12-20": "storm",
        "2026-12-21": "rain",
        "2026-12-22": "cloudy",
        "2026-12-23": "breeze",
    });
    assert.equal(tie1.dominant, "breeze"); // 四者各 1，breeze 在 storm/rain/cloudy 前
    const tie2 = getWeatherJarSummary(NOW, {
        "2026-12-23": "rain",
        "2026-12-24": "cloudy",
    });
    assert.equal(tie2.dominant, "cloudy");
    const tie3 = getWeatherJarSummary(NOW, {
        "2026-12-23": "breeze",
        "2026-12-24": "rain",
    });
    assert.equal(tie3.dominant, "breeze");
    // 出现次数多者胜出
    const clear = getWeatherJarSummary(NOW, {
        "2026-12-22": "sunny",
        "2026-12-23": "sunny",
        "2026-12-24": "rain",
    });
    assert.equal(clear.dominant, "sunny");
    assert.deepEqual(WEATHER_JAR_ORDER, ["sunny", "breeze", "cloudy", "rain", "storm"]);
});

test("recordedDays 与周回响分档：0 / 1-2 / 3-5 / 6-7 天，再按 dominant 补一句", () => {
    assert.equal(getWeeklyBaseLine(1), WEEKLY_BASE_LINES.few);
    assert.equal(getWeeklyBaseLine(2), WEEKLY_BASE_LINES.few);
    assert.equal(getWeeklyBaseLine(3), WEEKLY_BASE_LINES.some);
    assert.equal(getWeeklyBaseLine(5), WEEKLY_BASE_LINES.some);
    assert.equal(getWeeklyBaseLine(6), WEEKLY_BASE_LINES.most);
    assert.equal(getWeeklyBaseLine(7), WEEKLY_BASE_LINES.most);

    const summary = getWeatherJarSummary(NOW, {
        "2026-12-24": "rain",
        "2026-12-23": "rain",
    });
    assert.equal(summary.recordedDays, 2);
    assert.equal(summary.dominant, "rain");
    const echo = buildWeeklyEcho(summary.recordedDays, summary.dominant);
    assert.ok(echo.includes(WEEKLY_BASE_LINES.few));
    assert.ok(echo.includes(WEEKLY_DOMINANT_LINES.rain));
    // 无 dominant 只有基础句
    assert.equal(buildWeeklyEcho(4, null), WEEKLY_BASE_LINES.some);
    assert.equal(buildWeeklyEcho(0, "sunny"), WEEKLY_BASE_LINES.none);
});

test("非法值/非对象记录安全忽略", () => {
    const summary = getWeatherJarSummary(NOW, {
        "2026-12-23": "unknown",
        "2026-12-24": 123,
    });
    assert.equal(summary.recordedDays, 0);
    assert.deepEqual(summary.days.map((d) => d.moodKey), [null, null, null, null, null, null, null]);
    assert.equal(getWeatherJarSummary(NOW, null).recordedDays, 0);
    assert.equal(getWeatherJarSummary(NOW, "x").recordedDays, 0);
});

test("摇瓶状态：独立 key 读写、递增与坏数据回退、storage 抛错不崩", () => {
    store = {};
    throwOnStorage = false;
    assert.deepEqual(loadWeatherJarState(), defaultWeatherJarState());
    const first = recordShake(NOW);
    assert.deepEqual(first, { version: 1, shakes: 1, lastShakeDate: "2026-12-24" });
    assert.deepEqual(store[WEATHER_JAR_STORAGE_KEY], first);
    const second = recordShake(new Date(2026, 11, 25, 8));
    assert.equal(second.shakes, 2);
    assert.equal(second.lastShakeDate, "2026-12-25");
    assert.deepEqual(loadWeatherJarState(), second);

    assert.deepEqual(normalizeWeatherJarState("bad-json"), defaultWeatherJarState());
    assert.deepEqual(normalizeWeatherJarState([1]), defaultWeatherJarState());
    assert.deepEqual(normalizeWeatherJarState({ version: 2, shakes: 3 }), defaultWeatherJarState());
    assert.deepEqual(
        normalizeWeatherJarState({ version: 1, shakes: "x", lastShakeDate: 5 }),
        defaultWeatherJarState(),
    );
    store = { [WEATHER_JAR_STORAGE_KEY]: "not-json-{" };
    assert.deepEqual(loadWeatherJarState(), defaultWeatherJarState());

    throwOnStorage = true;
    try {
        assert.deepEqual(loadWeatherJarState(), defaultWeatherJarState());
        const state = recordShake(NOW);
        assert.equal(state.shakes, 1);
    } finally {
        throwOnStorage = false;
    }
});

test("不写 neihao_mood_weather_v1：天气记录只读，只写自己的装饰 key", () => {
    const weather = { "2026-12-24": "sunny", "2026-12-23": "rain" };
    store = { [WEATHER_KEY]: { ...weather }, daily_records: "keep" };
    const summary = getWeatherJarSummary(NOW);
    assert.equal(summary.recordedDays, 2);
    assert.equal(summary.dominant, "sunny"); // sunny 与 rain 各 1，按顺序取先
    recordShake(NOW);
    assert.deepEqual(store[WEATHER_KEY], weather);
    assert.equal(store.daily_records, "keep");
    assert.deepEqual(Object.keys(store).sort(), [WEATHER_KEY, "daily_records", WEATHER_JAR_STORAGE_KEY].sort());
});

test("文案配置：摇瓶反应 ≥12 条（三组）、周回响 ≥6 条、禁词清零", () => {
    const groups = Object.keys(SHAKE_REACTIONS);
    assert.deepEqual(groups.sort(), ["empty", "today", "weekly"]);
    let total = 0;
    for (const group of groups) {
        assert.ok(SHAKE_REACTIONS[group].length >= 4, `${group} 反应不足`);
        for (const item of SHAKE_REACTIONS[group]) {
            assert.ok(item.text.length > 0);
            assert.ok(typeof item.action === "string" && item.action.length > 0);
            total += 1;
        }
    }
    assert.ok(total >= 12);
    const summaryCount = Object.keys(WEEKLY_BASE_LINES).length + Object.keys(WEEKLY_DOMINANT_LINES).length;
    assert.ok(summaryCount >= 6);
    assert.equal(Object.keys(WEATHER_JAR_LABELS).length, 5);

    const allCopy = [
        ...groups.flatMap((g) => SHAKE_REACTIONS[g].map((i) => i.text)),
        ...Object.values(WEEKLY_BASE_LINES),
        ...Object.values(WEEKLY_DOMINANT_LINES),
    ].join("\n");
    assert.doesNotMatch(allCopy, /预测|运势|占卜|吉凶|宜忌|签|游戏|玩法|抽奖|排行|奖励|领取|任务/);
    assert.equal(pickShakeGroup("sunny", 3), "today");
    assert.equal(pickShakeGroup(null, 3), "weekly");
    assert.equal(pickShakeGroup("sunny", 0), "empty");
});
