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

test("公共入口统一命名为大家怎么选", () => {
    assert.match(read("src/pages/spend/index.vue"), /大家怎么选/);
    assert.doesNotMatch(read("src/pages/spend/index.vue"), />\s*广场\s*</);
});

test("用户文案不再限定下单或购买行为", () => {
    for (const path of userFacingFiles) {
        assert.doesNotMatch(read(path), /下单|购买/, path);
    }
});

test("大厅卡片明确显示当前用户投了什么", () => {
    const source = read("src/components/spend-square.vue");
    assert.match(source, /你选择了：可以/);
    assert.match(source, /你选择了：再想想/);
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

test("公开发布直接展示安全提示，不要求勾选", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.doesNotMatch(source, /agreementAccepted|agreement-check|consent-row/);
    assert.match(source, /class="safety-note"/);
    assert.match(source, /内容会进行安全检查，请勿填写个人信息/);
});

test("发布页使用紧凑表单且不显示顶部大标题", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.doesNotMatch(source, /form-title|form-head|form-kicker/);
    assert.match(source, /class="settings"/);
    assert.match(source, /class="segment-item"/);
    assert.match(source, /showExtras/);
    assert.match(source, /showSettings/);
    assert.match(source, /settingsSummary/);
});

test("大厅文案避免社区化和专业建议式表达", () => {
    const square = read("src/components/spend-square.vue");
    const detail = read("src/pages/spend-public/index.vue");
    const create = read("src/pages/spend-create/index.vue");

    assert.match(square, /大家怎么选/);
    assert.match(square, /暂无内容/);
    assert.match(detail, /选择结果仅供娱乐参考/);
    assert.match(create, /大家怎么选/);

    for (const source of [square, detail]) {
        assert.doesNotMatch(
            source,
            /听劝大厅|匿名选择板|公开内容|样本|怎么劝|不构成专业建议|消费/,
        );
    }
});
