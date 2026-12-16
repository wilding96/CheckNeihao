import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

const { getTodayMoodKey, setTodayMoodKey, loadMoodWeatherRecords } =
    await import("../src/composables/use-mood-weather.ts");

const STORAGE_KEY = "neihao_mood_weather_v1";
let store = {};
globalThis.uni = {
    getStorageSync(key) {
        return store[key];
    },
    setStorageSync(key, value) {
        store[key] = value;
    },
    removeStorageSync(key) {
        delete store[key];
    },
};

test("选中心情按天保存并可读回", () => {
    store = {};
    const date = new Date(2026, 11, 16);
    assert.equal(getTodayMoodKey(date), null);
    setTodayMoodKey("sunny", date);
    assert.equal(getTodayMoodKey(date), "sunny");
    assert.deepEqual(loadMoodWeatherRecords(), { "2026-12-16": "sunny" });
});

test("同一天重复选择以最后一次为准", () => {
    store = {};
    const date = new Date(2026, 11, 16);
    setTodayMoodKey("cloudy", date);
    setTodayMoodKey("rain", date);
    assert.equal(getTodayMoodKey(date), "rain");
    assert.deepEqual(loadMoodWeatherRecords(), { "2026-12-16": "rain" });
});

test("跨天读取为未选，且不影响其他日期记录", () => {
    store = {};
    const today = new Date(2026, 11, 16);
    const nextDay = new Date(2026, 11, 17);
    setTodayMoodKey("breeze", today);
    assert.equal(getTodayMoodKey(nextDay), null);
    assert.equal(getTodayMoodKey(today), "breeze");
});

test("存储损坏或非对象时安全回退为空记录", () => {
    store = { [STORAGE_KEY]: "not-json-{" };
    assert.deepEqual(loadMoodWeatherRecords(), {});
    store = { [STORAGE_KEY]: [1, 2, 3] };
    assert.deepEqual(loadMoodWeatherRecords(), {});
    store = { [STORAGE_KEY]: { "2026-12-16": 123 } };
    assert.deepEqual(loadMoodWeatherRecords(), {});
});

test("首页接入按天记录与已选态/重新选择", () => {
    const homePage = readFileSync(
        resolvePath(root, "src/pages/home/index.vue"),
        "utf8",
    );
    assert.match(homePage, /use-mood-weather/);
    assert.match(homePage, /getTodayMoodKey/);
    assert.match(homePage, /setTodayMoodKey/);
    assert.match(homePage, /dockVisible/);
    assert.match(homePage, /startReselect/);
    assert.match(homePage, /重新选择/);
});
