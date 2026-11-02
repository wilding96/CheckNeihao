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

test("创建页支持公开发布和朋友分享", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.match(source, /const visibility = ref<SpendVisibility>\("public"\)/);
    assert.match(source, /visibility = 'public'/);
    assert.match(source, /visibility = 'private'/);
    assert.doesNotMatch(source, /听劝大厅/);
});

test("用户文案不再限定下单或购买行为", () => {
    for (const path of userFacingFiles) {
        assert.doesNotMatch(read(path), /下单|购买/, path);
    }
});

test("我的操作使用固定两行布局避免安卓换行错乱", () => {
    const source = read("src/pages/spend-detail/index.vue");
    assert.match(source, /class="owner-action-row"/);
    assert.match(source, /class="owner-action-cell"/);
    assert.match(
        source,
        /\.owner-action-cell\s*\{[^}]*flex:\s*1 1 0;[^}]*width:\s*0;/s,
    );
    assert.match(
        source,
        /button\.owner-action\s*\{[^}]*width:\s*100%;[^}]*margin:\s*0;/s,
    );
});

test("结果页理由标签默认展示并横向平铺", () => {
    const source = read("src/pages/spend-detail/index.vue");
    assert.doesNotMatch(source, /showTags|看看理由|tag-summary-toggle/);
    assert.match(source, /v-if="tagTotal > 0" class="tag-summary"/);
    assert.match(source, /v-for="item in request\.tagSummary"/);
    assert.match(source, /class="tag-summary-chip"/);
    assert.match(
        source,
        /\.tag-summary-list\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;/s,
    );
});
