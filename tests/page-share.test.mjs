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

for (const page of pages) {
    test(`${page.path} 支持微信转发`, () => {
        assert.match(readPage(page.path), /onShareAppMessage\s*\(/);
    });
}

