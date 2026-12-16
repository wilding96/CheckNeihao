import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";

const root = resolve(import.meta.dirname, "..");
const pagesConfig = JSON.parse(
    readFileSync(resolve(root, "src/pages.json"), "utf8"),
);

test("底栏使用新的两个菜单名", () => {
    assert.deepEqual(
        pagesConfig.tabBar.list.map((item) => item.text),
        ["不内耗", "心情卡"],
    );
});

test("底栏使用轻量贴纸风格的文字与背景配色", () => {
    assert.equal(pagesConfig.tabBar.color.toUpperCase(), "#746E68");
    assert.equal(pagesConfig.tabBar.selectedColor.toUpperCase(), "#1A1A1A");
    assert.equal(pagesConfig.tabBar.backgroundColor.toUpperCase(), "#FFFFFF");
    assert.equal(pagesConfig.tabBar.borderStyle, "black");
});

test("两个菜单都有普通态和选中态 PNG 图标", () => {
    const pngSignature = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    for (const item of pagesConfig.tabBar.list) {
        for (const key of ["iconPath", "selectedIconPath"]) {
            assert.match(item[key], /^static\/tabbar\/.+\.png$/);
            const icon = readFileSync(resolve(root, `src/${item[key]}`));
            assert.deepEqual(icon.subarray(0, 8), pngSignature);
        }
    }
});

test("选中态背景块使用足够大的视觉面积", () => {
    for (const item of pagesConfig.tabBar.list) {
        const png = PNG.sync.read(
            readFileSync(resolve(root, `src/${item.selectedIconPath}`)),
        );
        let minX = png.width;
        let maxX = -1;
        let minY = png.height;
        let maxY = -1;

        for (let y = 0; y < png.height; y += 1) {
            for (let x = 0; x < png.width; x += 1) {
                const offset = (y * png.width + x) * 4;
                const red = png.data[offset];
                const green = png.data[offset + 1];
                const blue = png.data[offset + 2];
                const alpha = png.data[offset + 3];
                if (red > 170 && green < 110 && blue < 90 && alpha > 180) {
                    minX = Math.min(minX, x);
                    maxX = Math.max(maxX, x);
                    minY = Math.min(minY, y);
                    maxY = Math.max(maxY, y);
                }
            }
        }

        assert.ok(maxX - minX + 1 >= 68, `${item.text} 背景块宽度不足`);
        assert.ok(maxY - minY + 1 >= 56, `${item.text} 背景块高度不足`);
    }
});

test("选中态使用柔和阴影而不是大面积近黑像素", () => {
    for (const item of pagesConfig.tabBar.list) {
        const png = PNG.sync.read(
            readFileSync(resolve(root, `src/${item.selectedIconPath}`)),
        );
        let nearBlackPixels = 0;

        for (let index = 0; index < png.data.length; index += 4) {
            const red = png.data[index];
            const green = png.data[index + 1];
            const blue = png.data[index + 2];
            const alpha = png.data[index + 3];
            if (red < 45 && green < 45 && blue < 45 && alpha > 180) {
                nearBlackPixels += 1;
            }
        }

        assert.ok(
            nearBlackPixels < 80,
            `${item.text} 选中态仍有 ${nearBlackPixels} 个近黑像素`,
        );
    }
});
