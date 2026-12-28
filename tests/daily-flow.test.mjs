import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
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

const { getScoreBand, getLevelCounts } = await import(
    "../src/composables/use-question-generator.ts"
);

function read(path) {
    return readFileSync(resolvePath(root, path), "utf8");
}

test("内耗等级三档阈值：≥25 极度 / 12–24 轻度 / ≤11 正常", () => {
    assert.equal(getScoreBand(30), "high");
    assert.equal(getScoreBand(25), "high");
    assert.equal(getScoreBand(24), "mid");
    assert.equal(getScoreBand(12), "mid");
    assert.equal(getScoreBand(11), "low");
    assert.equal(getScoreBand(0), "low");
});

test("内耗等级天数为 daily_records 累计天数，跳过 0 分计入正常档", () => {
    const today = new Date();
    const day = (offset) => {
        const d = new Date(today);
        d.setDate(d.getDate() - offset);
        return d.toDateString();
    };
    store = {
        daily_records: JSON.stringify([
            { date: day(0), questionId: "q1", optionIndex: 0, score: 28, answered: true },
            { date: day(1), questionId: "q2", optionIndex: 1, score: 14, answered: true },
            { date: day(2), questionId: "q3", optionIndex: 2, score: 8, answered: true },
            { date: day(3), questionId: "q4", optionIndex: 3, score: 0, answered: true },
            { date: day(4), questionId: "q5", optionIndex: 0, score: 25, answered: false },
        ]),
    };
    assert.deepEqual(getLevelCounts(), { high: 1, mid: 1, low: 2 });
});

test("daily 三屏：无斜纹、无旧 RewardModal / ResultSection，提交移到按钮并写入挑战完成标记", () => {
    const daily = read("src/pages/daily/index.vue");
    assert.doesNotMatch(daily, /repeating-linear-gradient/);
    assert.doesNotMatch(daily, /<RewardModal|reward-modal/);
    assert.doesNotMatch(daily, /<ResultSection|result-section\.vue/);
    assert.match(daily, /#fff6ea/i);
    assert.match(daily, /variant="cream"/);
    assert.match(daily, /hide-question/);
    assert.match(daily, /submitDailyRecord/);
    assert.match(daily, /recordAnswerCompletion/);
    assert.match(daily, /trackDailyAnswer/);
    assert.match(daily, /checkUnlocks/);
    assert.match(daily, /reward_shown_date/);
    assert.match(daily, /hasAnsweredToday/);
    assert.match(daily, /getRecordForDate/);
    assert.match(daily, /跳过此题/);
    assert.match(daily, /今日诊断/);
    assert.match(daily, /挑战完成/);
    assert.match(daily, /onShareAppMessage/);
    // 提交只在 finalizeDaily 中发生一次（onOptionClick 不再落库）
    const optionClick = daily.slice(
        daily.indexOf("const onOptionClick"),
        daily.indexOf("function finalizeDaily"),
    );
    assert.ok(optionClick.length > 0);
    assert.doesNotMatch(optionClick, /submitDailyRecord|recordAnswerCompletion|checkUnlocks/);
});

test("首页不再弹旧 RewardModal", () => {
    const home = read("src/pages/home/index.vue");
    assert.doesNotMatch(home, /<RewardModal|reward-modal|checkPendingReward/);
});

test("AnswerCard 换新皮肤且保留整蛊 / 粒子 / 陪答员", () => {
    const card = read("src/components/answer-card.vue");
    assert.match(card, /PetMascot/);
    assert.match(card, /getDailyPetTeam/);
    assert.match(card, /今日陪答员/);
    assert.match(card, /hideQuestion/);
    assert.match(card, /#24201f/i);
    assert.match(card, /border-radius:\s*30rpx/);
    // 整蛊反馈条跟随奶油贴纸风：浅底 + 粗墨边 + 硬阴影，不再用旧深色渐变
    assert.match(card, /\.ac-feedback\.fb-fled\s*\{[^}]*background-color:\s*#ffe3dc/i);
    assert.doesNotMatch(card, /linear-gradient\(135deg, #24201f/i);
    // 8 种整蛊 + 粒子都还在
    for (const trick of [
        "trick-dangle",
        "trick-soul",
        "trick-loading",
        "trick-flick",
        "trick-dodge",
        "trick-shake",
        "trick-tremble",
    ]) {
        assert.match(card, new RegExp(trick));
    }
    assert.match(card, /ac-particle-layer/);
});

test("quiz 多题页同步换皮：奶油底、无场景渐变背景、保留退出确认与分享", () => {
    const quiz = read("src/pages/quiz/index.vue");
    assert.match(quiz, /#fff6ea/i);
    assert.doesNotMatch(quiz, /mixColor|SCENE_COLORS/);
    assert.match(quiz, /variant="cream"/);
    assert.match(quiz, /showExitModal/);
    assert.match(quiz, /isLastQuestion/);
    assert.match(quiz, /onShareAppMessage/);
    assert.match(quiz, /pages\/result\/index/);
});

test("诊断 / 完成屏组件与新增素材存在", () => {
    const diagnosis = read("src/components/daily-diagnosis-screen.vue");
    assert.match(diagnosis, /今日诊断/);
    assert.match(diagnosis, /来自内耗实验室/);
    assert.doesNotMatch(diagnosis, /stampLines/);
    assert.match(diagnosis, /轻度/);
    assert.match(diagnosis, /正常/);
    for (const stamp of ["high", "mid", "low"]) {
        assert.match(
            diagnosis,
            new RegExp(`/static/daily/stamp-${stamp}\\.png`),
            `诊断屏缺少 stamp-${stamp}.png 引用`,
        );
        const stampPath = resolvePath(root, `src/static/daily/stamp-${stamp}.png`);
        assert.ok(existsSync(stampPath), `stamp-${stamp}.png 不存在`);
        const stampBuf = readFileSync(stampPath);
        assert.deepEqual(
            stampBuf.subarray(0, 8),
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
            `stamp-${stamp}.png 不是 PNG`,
        );
    }
    assert.match(diagnosis, /知道了/);
    assert.match(diagnosis, /释放一下/);
    assert.match(diagnosis, /ICON_RAINBOW_SRC/);

    const complete = read("src/components/daily-complete-screen.vue");
    assert.match(complete, /挑战完成/);
    assert.match(complete, /在内耗的路上/);
    assert.match(complete, /再来一题/);
    assert.match(complete, /返回首页/);
    assert.match(complete, /HAPPY_MASCOT_SRC/);
    assert.match(complete, /ROBOT_SRC/);

    for (const asset of [
        "src/static/home-art/mascot_cheer.png",
        "src/static/home-art/icon_rainbow.png",
    ]) {
        assert.ok(existsSync(resolvePath(root, asset)), `${asset} 不存在`);
        const buf = readFileSync(resolvePath(root, asset));
        assert.deepEqual(
            buf.subarray(0, 8),
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        );
    }
});
