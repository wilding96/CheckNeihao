import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

function read(path) {
    return readFileSync(resolve(root, path), "utf8");
}

const userFacingFiles = [
    "src/pages/spend/index.vue",
    "src/pages/spend-create/index.vue",
    "src/pages/spend-detail/index.vue",
    "src/utils/spend-format.ts",
];

test("分享版不提供听劝大厅入口", () => {
    assert.doesNotMatch(read("src/pages/spend/index.vue"), /听劝大厅/);
    assert.doesNotMatch(read("src/pages/spend-create/index.vue"), /听劝大厅/);
});

test("创建页固定为分享给朋友", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.match(source, /visibility: "private"/);
    assert.doesNotMatch(source, /发到哪里/);
    assert.doesNotMatch(source, /公开规则/);
});

test("用户文案不再限定下单或购买行为", () => {
    for (const path of userFacingFiles) {
        assert.doesNotMatch(read(path), /下单|购买/, path);
    }
});

test("我的操作使用固定两行布局避免安卓换行错乱", () => {
    const source = read("src/pages/spend-detail/index.vue");
    assert.match(source, /class="owner-action-row"/);
});
