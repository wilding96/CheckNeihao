import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

function read(path) {
    return readFileSync(resolve(root, path), "utf8");
}

test("提交页支持选择最多三张图片并展示上传过程", () => {
    const source = read("src/pages/spend-create/index.vue");
    assert.match(source, /chooseImage/);
    assert.match(source, /images\.length < 3/);
    assert.match(source, /正在上传图片/);
});

test("分享版列表展示第一张图片和多图省略号", () => {
    const source = read("src/pages/spend/index.vue");
    assert.match(source, /item\.images\[0\]/);
    assert.match(source, /item\.images\[0\]\.url/);
    assert.match(source, /image-more/);
    assert.match(source, />\s*\.\.\.\s*</);
});

test("图片标题使用相关图片而不是现场图片", () => {
    const source = read("src/components/spend-image-gallery.vue");
    assert.match(source, /相关图片/);
    assert.doesNotMatch(source, /现场图片/);
});

test("提交页图片从左侧连续排列，不会被 space-between 撑开", () => {
    const source = read("src/pages/spend-create/index.vue");
    const imageGrid = source.match(/\.image-grid\s*\{[^}]*\}/s)?.[0] || "";
    assert.match(imageGrid, /justify-content:\s*flex-start/);
    assert.doesNotMatch(imageGrid, /space-between/);
});

test("详情页支持图片预览与发起人单图删除", () => {
    const privateDetail = read("src/pages/spend-detail/index.vue");
    assert.match(privateDetail, /previewImage/);
    assert.match(privateDetail, /removeImage/);
});

test("相关图片支持微信图片分享菜单", () => {
    const uploads = read("src/utils/spend-images.ts");
    const gallery = read("src/components/spend-image-gallery.vue");
    assert.match(uploads, /showShareImageMenu/);
    assert.match(uploads, /wx\.downloadFile/);
    assert.match(gallery, /image\.url \|\| image\.fileId/);
    assert.match(gallery, /gallery-share/);
});

test("云函数将图片转换为临时访问地址", () => {
    const handlers = read("cloudfunctions/spendApi/handlers.js");
    assert.match(handlers, /getTempFileURL/);
    assert.match(handlers, /tempFileURL/);
    assert.match(handlers, /withTemporaryImageUrls/);
});

test("云函数声明文字和图片安全检测权限", () => {
    const config = JSON.parse(
        read("cloudfunctions/spendApi/config.json"),
    );
    assert.ok(
        config.permissions.openapi.includes("security.msgSecCheck"),
    );
    assert.ok(
        config.permissions.openapi.includes("security.imgSecCheck"),
    );
});

test("图片预览关闭后详情页不会因 onShow 自动刷新", () => {
    const privateDetail = read("src/pages/spend-detail/index.vue");
    assert.doesNotMatch(privateDetail, /onShow\s*\(/);
});
