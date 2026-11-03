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

test("听人劝页直接渲染广场，避免子组件缓存导致空白", () => {
    const source = read("src/pages/spend/index.vue");
    assert.match(source, /const activeTab = ref<"square" \| "mine">\("square"\)/);
    assert.match(source, /listPublicSpendRequests/);
    assert.match(source, /class="public-list"/);
    assert.match(source, /openPublicDetail/);
    assert.doesNotMatch(source, /SpendSquare/);
});

test("发起页使用十字路口交互并默认仅分享链接", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.match(source, /direction-yes/);
    assert.match(source, /direction-no/);
    assert.match(source, /const visibility = ref<SpendVisibility>\("private"\)/);
    assert.match(source, /selectVisibility\('public'\)/);
    assert.match(source, /selectVisibility\('private'\)/);
    assert.match(source, /agreementAccepted/);
    assert.match(source, /我已阅读并同意.*公开规则/);
    assert.doesNotMatch(source, /A \/ B DECISION|站上十字路口|把纠结写成一句话/);
    assert.doesNotMatch(source, /听劝大厅/);
    assert.match(
        source,
        /\.field-input,\s*\.field-textarea\s*\{[^}]*width:\s*100%;[^}]*max-width:\s*100%;[^}]*box-sizing:\s*border-box;/s,
    );
    assert.match(
        source,
        /\.question-card\s*\{[^}]*background:\s*#fffdf9;[^}]*color:\s*#2c2722;/s,
    );
    assert.match(
        source,
        /\.question-input\s*\{[^}]*color:\s*#2c2722;[^}]*font-weight:\s*500;/s,
    );
});

test("公开详情不展示未填写的预算和备选方案", () => {
    const source = read("src/pages/spend-public/index.vue");
    assert.match(source, /v-if="request\.priceCents > 0"/);
    assert.match(source, /v-if="request\.alternative"/);
    assert.doesNotMatch(source, /未填写预算|未补充另一个选项|没有写替代方案/);
    assert.doesNotMatch(source, /font-weight:\s*(900|950)/);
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
