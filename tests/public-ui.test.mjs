import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

function read(path) {
    return readFileSync(resolve(root, path), "utf8");
}

const userFacingFiles = [
    "src/components/spend-square.vue",
    "src/pages/spend/index.vue",
    "src/pages/spend-create/index.vue",
    "src/pages/spend-detail/index.vue",
    "src/pages/spend-public/index.vue",
    "src/utils/spend-format.ts",
];

test("公共入口统一命名为听劝大厅", () => {
    assert.match(read("src/pages/spend/index.vue"), /听劝大厅/);
    assert.doesNotMatch(read("src/pages/spend/index.vue"), />\s*广场\s*</);
});

test("用户文案不再限定下单或购买行为", () => {
    for (const path of userFacingFiles) {
        assert.doesNotMatch(read(path), /下单|购买/, path);
    }
});

test("大厅卡片明确显示当前用户投了什么", () => {
    const source = read("src/components/spend-square.vue");
    assert.match(source, /你投了：可以/);
    assert.match(source, /你投了：再想想/);
});

test("大厅投票汇总用 emoji 和高亮数字区分可以与否", () => {
    const source = read("src/components/spend-square.vue");
    assert.match(source, /vote-count-pill yes/);
    assert.match(source, /vote-count-pill no/);
    assert.match(source, /👍/);
    assert.match(source, /🙅/);
    assert.match(source, /vote-count-number/);
});

test("公开发布成功后进入公开详情而不是私密邀请页", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.match(source, /result\.request\.visibility === "public"/);
    assert.match(source, /\/pages\/spend-public\/index\?requestId=/);
});

test("我的操作使用固定两行布局避免安卓换行错乱", () => {
    const source = read("src/pages/spend-detail/index.vue");
    assert.match(source, /class="owner-action-row"/);
});

test("公开发布使用一个勾选完成规则确认", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.match(source, /agreementAccepted/);
    assert.match(source, /我已了解公开规则/);
    assert.match(source, /投票结果仅供娱乐/);
});
