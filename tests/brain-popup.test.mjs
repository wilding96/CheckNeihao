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

const {
    BRAIN_POPUP_REPORT_KEY,
    getDailyPopups,
    getEscapedPopupText,
    getTodayPopupReport,
    loadPopupReport,
    normalizePopupReport,
    pickReportEnding,
    popupDateKey,
    resolvePopupShowAction,
    savePopupReport,
} = await import("../src/composables/use-brain-popup.ts");
const {
    BRAIN_POPUP_COPY,
    BRAIN_POPUP_COUNT,
    BRAIN_POPUP_MAX_LEN,
    BRAIN_POPUP_STUBBORN_COUNT,
    BRAIN_POPUP_TITLE,
    POPUP_FLOAT_LINES,
    POPUP_REPORT_ENDINGS,
} = await import("../src/data/brain-popups.ts");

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

const NOW = new Date(2026, 11, 24, 9, 30, 0);

test("每日 12 条：同日期确定性相同、不同日期轮换，且不重复", () => {
    const a = getDailyPopups(NOW);
    const b = getDailyPopups(new Date(2026, 11, 24, 23, 59));
    assert.deepEqual(a, b);
    assert.equal(a.length, BRAIN_POPUP_COUNT);
    assert.equal(a.length, 12);
    assert.equal(new Set(a.map((item) => item.text)).size, 12);
    assert.equal(new Set(a.map((item) => item.id)).size, 12);
    for (const item of a) {
        assert.ok(BRAIN_POPUP_COPY.includes(item.text));
        assert.equal(item.id, `2026-12-24-${a.indexOf(item)}`);
    }

    const next = getDailyPopups(new Date(2026, 11, 25, 0, 1));
    assert.notDeepEqual(next.map((i) => i.text), a.map((i) => i.text));
    // 连续多天都稳定 12 条且不重复
    for (let d = 1; d <= 10; d += 1) {
        const items = getDailyPopups(new Date(2026, 11, 24 + d));
        assert.equal(items.length, 12);
        assert.equal(new Set(items.map((i) => i.text)).size, 12);
    }
});

test("每日恰好 3 条顽固弹窗，其余 9 条普通", () => {
    const items = getDailyPopups(NOW);
    const stubborn = items.filter((item) => item.stubborn);
    assert.equal(BRAIN_POPUP_STUBBORN_COUNT, 3);
    assert.equal(stubborn.length, 3);
    assert.deepEqual(
        items.map((item, i) => (item.stubborn ? i : -1)).filter((i) => i >= 0),
        [0, 4, 8],
    );
});

test("文案池：36-45 条、单条 ≤22 字、标题与禁词合规", () => {
    assert.equal(BRAIN_POPUP_TITLE, "脑内小剧场.exe");
    assert.ok(BRAIN_POPUP_COPY.length >= 36 && BRAIN_POPUP_COPY.length <= 45);
    assert.equal(new Set(BRAIN_POPUP_COPY).size, BRAIN_POPUP_COPY.length);
    for (const text of BRAIN_POPUP_COPY) {
        assert.ok(text.length > 0 && text.length <= BRAIN_POPUP_MAX_LEN, `超长：${text}`);
    }
    assert.equal(BRAIN_POPUP_MAX_LEN, 22);
    assert.ok(POPUP_REPORT_ENDINGS.length >= 4 && POPUP_REPORT_ENDINGS.length <= 6);
    assert.ok(POPUP_FLOAT_LINES.length >= 6 && POPUP_FLOAT_LINES.length <= 8);

    const allCopy = [
        BRAIN_POPUP_TITLE,
        ...BRAIN_POPUP_COPY,
        ...POPUP_REPORT_ENDINGS,
        ...POPUP_FLOAT_LINES,
    ].join("\n");
    assert.doesNotMatch(
        allCopy,
        /清理|加速|杀毒|安全检测|内存不足|病毒|木马|垃圾|广告|红包|中奖|转账|游戏|玩法|闯关|排行|抽奖|运势|占卜|吉凶|宜忌|签/,
    );
});

test("报告读写：当天写入/覆盖、跨天不算当天、坏数据回退 null", () => {
    store = {};
    throwOnStorage = false;
    assert.equal(loadPopupReport(), null);
    assert.equal(getTodayPopupReport(NOW), null);

    const popups = getDailyPopups(NOW);
    const escaped = getEscapedPopupText(popups);
    assert.equal(escaped, popups[11].text);

    const saved = savePopupReport({ count: 12, escapedText: escaped }, NOW);
    assert.deepEqual(saved, {
        version: 1,
        dateKey: "2026-12-24",
        count: 12,
        escapedText: escaped,
        doneAt: NOW.getTime(),
    });
    assert.deepEqual(store[BRAIN_POPUP_REPORT_KEY], saved);
    assert.deepEqual(loadPopupReport(), saved);
    assert.deepEqual(getTodayPopupReport(NOW), saved);
    assert.equal(getTodayPopupReport(new Date(2026, 11, 25)), null);

    // 当天重玩覆盖
    const over = savePopupReport({ count: 12, escapedText: "重玩覆盖" }, new Date(2026, 11, 24, 20));
    assert.equal(loadPopupReport().escapedText, "重玩覆盖");
    assert.equal(over.dateKey, "2026-12-24");
    assert.equal(loadPopupReport().doneAt, new Date(2026, 11, 24, 20).getTime());

    // 坏数据回退 null
    assert.equal(normalizePopupReport("not-json-{"), null);
    assert.equal(normalizePopupReport("[1,2]"), null);
    assert.equal(normalizePopupReport({ version: 2, dateKey: "2026-12-24", count: 1, escapedText: "", doneAt: 1 }), null);
    assert.equal(normalizePopupReport({ version: 1, dateKey: "bad", count: 1, escapedText: "", doneAt: 1 }), null);
    assert.equal(normalizePopupReport({ version: 1, dateKey: "2026-12-24", count: -1, escapedText: "", doneAt: 1 }), null);
    store = { [BRAIN_POPUP_REPORT_KEY]: "not-json-{" };
    assert.equal(loadPopupReport(), null);
    store = { [BRAIN_POPUP_REPORT_KEY]: { version: 1, dateKey: "2026-12-24", count: "12", escapedText: "", doneAt: 1 } };
    assert.equal(loadPopupReport(), null);
});

test("storage 抛错不崩：报告读写安全回退", () => {
    store = {};
    throwOnStorage = true;
    try {
        assert.equal(loadPopupReport(), null);
        assert.equal(getTodayPopupReport(NOW), null);
        const report = savePopupReport({ count: 12, escapedText: "漏网" }, NOW);
        assert.equal(report.count, 12);
        assert.equal(report.dateKey, "2026-12-24");
    } finally {
        throwOnStorage = false;
    }
    assert.deepEqual(store, {});
});

test("日期 key 用本地日历（不是 toISOString）与结语/空列表兜底", () => {
    // 本地 2026-12-24 00:30：若用 UTC 会掉到前一天（UTC+8 时区）
    assert.equal(popupDateKey(new Date(2026, 11, 24, 0, 30)), "2026-12-24");
    assert.equal(getEscapedPopupText([]), "");
    const ending = pickReportEnding(POPUP_REPORT_ENDINGS, NOW);
    assert.ok(POPUP_REPORT_ENDINGS.includes(ending));
    assert.equal(pickReportEnding(POPUP_REPORT_ENDINGS, NOW), ending);
    assert.equal(pickReportEnding([], NOW), "");
});

test("跨午夜完成：报告 dateKey 与结语按本轮开始日，doneAt 记实际完成时间", () => {
    store = {};
    throwOnStorage = false;
    const start = new Date(2026, 11, 24, 23, 59, 50);
    const end = new Date(2026, 11, 25, 0, 0, 15);
    const popups = getDailyPopups(start);
    const escaped = getEscapedPopupText(popups);

    // 仅传开始时间：dateKey 用开始日
    const onlyStart = savePopupReport({ count: 12, escapedText: escaped }, start);
    assert.equal(onlyStart.dateKey, "2026-12-24");
    assert.equal(onlyStart.doneAt, start.getTime());

    // 跨午夜：第三参 dateBase=开始日，doneAt=完成时间
    const saved = savePopupReport({ count: 12, escapedText: escaped }, end, start);
    assert.equal(saved.dateKey, "2026-12-24");
    assert.equal(saved.count, 12);
    assert.equal(saved.escapedText, escaped);
    assert.equal(saved.doneAt, end.getTime());
    assert.deepEqual(store[BRAIN_POPUP_REPORT_KEY], saved);

    // 归属开始日：开始日算今日报告，次日不算
    assert.deepEqual(getTodayPopupReport(start), saved);
    assert.equal(getTodayPopupReport(end), null);

    // 结语与开始日种子一致（同一轮 = 同一天）
    assert.equal(
        pickReportEnding(POPUP_REPORT_ENDINGS, start),
        pickReportEnding(POPUP_REPORT_ENDINGS, new Date(2026, 11, 24, 23, 59, 59)),
    );
    // 次日弹窗是另一组，报告里的漏网文案仍来自开始日那组
    const nextPopups = getDailyPopups(end);
    assert.notEqual(nextPopups[0].id, popups[0].id);
    assert.ok(popups.some((item) => item.text === saved.escapedText));
    assert.ok(popups.every((item) => item.id.startsWith(saved.dateKey)));
    assert.ok(nextPopups.every((item) => item.id.startsWith("2026-12-25")));
});

test("onShow 跨日判定：playing 保持本轮，report 跨日回 idle，idle 重建，页面接线一致", () => {
    assert.equal(resolvePopupShowAction("playing", "2026-12-24", "2026-12-24"), "keep");
    assert.equal(resolvePopupShowAction("playing", "2026-12-24", "2026-12-25"), "keep");
    assert.equal(resolvePopupShowAction("report", "2026-12-24", "2026-12-24"), "keep");
    assert.equal(resolvePopupShowAction("report", "2026-12-24", "2026-12-25"), "reset-idle");
    assert.equal(resolvePopupShowAction("idle", "2026-12-24", "2026-12-24"), "refresh-idle");
    assert.equal(resolvePopupShowAction("idle", "2026-12-24", "2026-12-25"), "refresh-idle");

    // 页面源码接线：startRound 快照日期，finishRound 用同一日期，onShow 走跨日判定
    const source = readFileSync(
        resolvePath(import.meta.dirname, "..", "src/pages/popup/index.vue"),
        "utf8",
    );
    assert.match(source, /roundStartedAt = now;/);
    assert.match(source, /const roundDate = roundStartedAt \?\? now;/);
    assert.match(source, /pickReportEnding\(POPUP_REPORT_ENDINGS, roundDate\)/);
    assert.match(source, /savePopupReport\(\s*\{ count: popups\.value\.length, escapedText: escaped \},\s*now,\s*roundDate,\s*\)/);
    assert.match(source, /resolvePopupShowAction\(phase\.value, viewDateKey\.value, todayKey\)/);
    assert.match(source, /if \(action === "reset-idle"\)/);
});
