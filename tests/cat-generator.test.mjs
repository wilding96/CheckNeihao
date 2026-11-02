import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

function read(path) {
    return readFileSync(resolve(root, path), "utf8");
}

function readCatSources() {
    const source = read("src/data/split-cats.ts");
    const assignment = source.indexOf("= ") + 2;
    const start = source.indexOf("[", assignment);
    const end = source.lastIndexOf("]");
    return JSON.parse(source.slice(start, end + 1));
}

function largestPathCoverage(cat) {
    const [viewWidth, viewHeight] = cat.viewBox
        .split(" ")
        .slice(2)
        .map(Number);
    const largest = cat.paths
        .map((path) => {
            const nums = (path.d.match(/-?\d+(?:\.\d+)?/g) || []).map(
                Number,
            );
            const xs = [];
            const ys = [];
            for (let index = 0; index + 1 < nums.length; index += 2) {
                xs.push(nums[index]);
                ys.push(nums[index + 1]);
            }
            return {
                width: Math.max(...xs) - Math.min(...xs),
                height: Math.max(...ys) - Math.min(...ys),
            };
        })
        .sort(
            (left, right) =>
                right.width * right.height - left.width * left.height,
        )[0];

    return {
        width: largest.width / viewWidth,
        height: largest.height / viewHeight,
    };
}

test("猫咪生成器只允许使用主体完整的素材", () => {
    const source = read("src/composables/use-cat-generator.ts");
    const match = source.match(
        /COMPLETE_CAT_SOURCE_INDICES\s*=\s*\[([\s\S]*?)\]\s*as const/,
    );
    assert.ok(match, "缺少完整猫咪素材白名单");

    const safeIndices = (match[1].match(/\d+/g) || []).map(Number);
    assert.deepEqual(safeIndices, [
        0, 1, 2, 5, 7, 8, 10, 11, 15, 16, 17, 18, 20, 21, 22,
    ]);

    const cats = readCatSources();
    for (const index of safeIndices) {
        const coverage = largestPathCoverage(cats[index]);
        assert.ok(
            coverage.width >= 0.78 && coverage.height >= 0.68,
            `${cats[index].name} 的主体轮廓不完整`,
        );
    }
});

test("猫咪随机、遗传、SVG 和画布渲染都经过完整素材归一化", () => {
    const source = read("src/composables/use-cat-generator.ts");
    assert.match(source, /normalizeCatGenome\(mutateGenome/);
    assert.match(source, /normalizeCatGenome\(\s*initialGenome/);
    assert.equal(
        (source.match(/const safeGenome = normalizeCatGenome\(genome\)/g) || [])
            .length,
        2,
    );
    assert.doesNotMatch(source, /Math\.random\(\) \* SPLIT_CATS\.length/);
});

test("猫咪变形参数保持在温和范围", () => {
    const source = read("src/composables/use-cat-generator.ts");
    assert.match(source, /strength: 1\.2 \+ Math\.random\(\) \* 3\.2/);
    assert.match(source, /clamp\(genome\.strength, 0\.8, 5\)/);
    assert.match(source, /scale: "12"/);
    assert.doesNotMatch(source, /scale: "1[48]"|scale: "20"/);
});
