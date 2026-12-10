import test from "node:test";
import assert from "node:assert/strict";
import {
    DAILY_CARD_POOLS,
    TUTORIAL_CARD_PRESETS,
    getMoodCardPreset,
} from "../src/data/mood-cards.ts";

test("教程卡固定为准点下班和偷偷开心", () => {
    assert.equal(TUTORIAL_CARD_PRESETS.normal.name, "准点下班");
    assert.equal(TUTORIAL_CARD_PRESETS.egg.name, "偷偷开心");
});

test("普通卡文案池有 10 张且内容完整", () => {
    const pool = DAILY_CARD_POOLS.normal;
    assert.equal(pool.length, 10);
    assert.equal(new Set(pool.map((item) => item.name)).size, pool.length);
    for (const preset of pool) {
        assert.ok(preset.name.length > 0);
        assert.ok(preset.message.length > 0);
        assert.ok(preset.energy > 0);
    }
});

test("每日卡文案按日期稳定轮换", () => {
    const date = new Date(2026, 11, 10);
    const first = getMoodCardPreset("normal", "daily", date);
    const second = getMoodCardPreset("normal", "daily", date);
    assert.equal(first.name, second.name);

    const names = new Set();
    for (let offset = 0; offset < DAILY_CARD_POOLS.normal.length; offset += 1) {
        const next = new Date(2026, 11, 10 + offset);
        names.add(getMoodCardPreset("normal", "daily", next).name);
    }
    assert.equal(names.size, DAILY_CARD_POOLS.normal.length);
});

test("教程抽卡不受日期轮换影响", () => {
    assert.equal(
        getMoodCardPreset("normal", "tutorial", new Date(2026, 0, 1)).name,
        "准点下班",
    );
    assert.equal(
        getMoodCardPreset("normal", "tutorial", new Date(2027, 5, 20)).name,
        "准点下班",
    );
});
