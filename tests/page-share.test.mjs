import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const pages = JSON.parse(
    readFileSync(resolve(root, "src/pages.json"), "utf8"),
).pages;

function readPage(pagePath) {
    return readFileSync(resolve(root, `src/${pagePath}.vue`), "utf8");
}

function shareHandlerSource(source) {
    const marker = "onShareAppMessage(";
    const start = source.indexOf(marker);
    return start >= 0 ? source.slice(start) : "";
}

for (const page of pages) {
    test(`${page.path} 支持微信转发`, () => {
        assert.match(readPage(page.path), /onShareAppMessage\s*\(/);
    });
}

test("观察详情为发起人提供续写入口", () => {
    const source = readPage("pages/spend-detail/index");
    assert.match(source, /再放一条进来/);
    assert.match(source, /goCreate/);
});

test("观察详情为投票者和访客提供我也放一条入口", () => {
    const source = readPage("pages/spend-detail/index");
    assert.match(source, /我也放一条/);
});

test("观察详情分享时沿用投票者已有的邀请链接", () => {
    const source = readPage("pages/spend-detail/index");
    assert.match(shareHandlerSource(source), /inviteToken\.value/);
});

test("观察详情投票标签使用固定两列，不依赖自动换行", () => {
    const source = readPage("pages/spend-detail/index");
    assert.match(source, /v-for="\(row, rowIndex\) in reasonTagRows"/);
    assert.match(source, /class="tag-row"/);
    assert.doesNotMatch(source, /\.tag-list\s*\{[^}]*flex-wrap/s);
});
