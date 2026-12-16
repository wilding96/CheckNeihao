import test from "node:test";
import assert from "node:assert/strict";

import {
    loadHomeStats,
    recordAnswerCompletion,
    getTodayAnswerCount,
    getLatestNeihaoValue,
} from "../src/composables/use-home-stats.ts";

const STORAGE_KEY = "neihao_home_stats_v1";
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

test("从未答题时计数为 0、内耗值为未测", () => {
    store = {};
    assert.equal(getTodayAnswerCount(), 0);
    assert.equal(getLatestNeihaoValue(), null);
    assert.deepEqual(loadHomeStats(), {
        dateKey: loadHomeStats().dateKey,
        count: 0,
        score: null,
    });
});

test("答题完成累加当日计数，并记录最近内耗值", () => {
    store = {};
    const date = new Date(2026, 11, 16);
    recordAnswerCompletion(78, date);
    assert.equal(getTodayAnswerCount(date), 1);
    assert.equal(getLatestNeihaoValue(), 78);

    recordAnswerCompletion(40, date);
    assert.equal(getTodayAnswerCount(date), 2);
    assert.equal(getLatestNeihaoValue(), 40);
});

test("跨天计数清零，内耗值跨天保留", () => {
    store = {};
    const day1 = new Date(2026, 11, 16);
    const day2 = new Date(2026, 11, 17);
    recordAnswerCompletion(66, day1);
    assert.equal(getTodayAnswerCount(day1), 1);
    assert.equal(getTodayAnswerCount(day2), 0);

    recordAnswerCompletion(90, day2);
    assert.equal(getTodayAnswerCount(day2), 1);
    assert.equal(getLatestNeihaoValue(), 90);
});

test("内耗值越界会夹在 0-100 内", () => {
    store = {};
    const date = new Date(2026, 11, 16);
    recordAnswerCompletion(150, date);
    assert.equal(getLatestNeihaoValue(), 100);
    recordAnswerCompletion(-20, date);
    assert.equal(getLatestNeihaoValue(), 0);
});

test("存储损坏时安全回退为空统计", () => {
    store = { [STORAGE_KEY]: "not-json-{" };
    assert.equal(getTodayAnswerCount(), 0);
    assert.equal(getLatestNeihaoValue(), null);
    store = { [STORAGE_KEY]: { dateKey: 123, count: "x", score: "bad" } };
    assert.equal(getTodayAnswerCount(), 0);
    assert.equal(getLatestNeihaoValue(), null);
});
