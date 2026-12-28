import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";

const root = resolve(import.meta.dirname, "..");
const pagesConfig = JSON.parse(
    readFileSync(resolve(root, "src/pages.json"), "utf8"),
);

function readIcon(relativePath) {
    return PNG.sync.read(readFileSync(resolve(root, `src/${relativePath}`)));
}

function eachOpaquePixel(png, visit) {
    for (let y = 0; y < png.height; y += 1) {
        for (let x = 0; x < png.width; x += 1) {
            const offset = (y * png.width + x) * 4;
            const red = png.data[offset];
            const green = png.data[offset + 1];
            const blue = png.data[offset + 2];
            const alpha = png.data[offset + 3];
            if (alpha > 180) visit({ x, y, red, green, blue });
        }
    }
}

test("底栏使用新的两个菜单名", () => {
    assert.deepEqual(
        pagesConfig.tabBar.list.map((item) => item.text),
        ["实验室", "心情卡"],
    );
});

test("底栏使用轻量贴纸风格的文字与背景配色", () => {
    assert.equal(pagesConfig.tabBar.color.toUpperCase(), "#746E68");
    assert.equal(pagesConfig.tabBar.selectedColor.toUpperCase(), "#24201F");
    assert.equal(pagesConfig.tabBar.backgroundColor.toUpperCase(), "#FFF6EA");
    assert.equal(pagesConfig.tabBar.borderStyle, "black");
});

test("两个菜单都有普通态和选中态 PNG 图标", () => {
    const pngSignature = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const expectedPaths = [
        "static/tabbar/lab.png",
        "static/tabbar/lab-active.png",
        "static/tabbar/mood.png",
        "static/tabbar/mood-active.png",
    ];
    const actualPaths = pagesConfig.tabBar.list.flatMap((item) => [
        item.iconPath,
        item.selectedIconPath,
    ]);
    assert.deepEqual(actualPaths, expectedPaths);

    for (const item of pagesConfig.tabBar.list) {
        for (const key of ["iconPath", "selectedIconPath"]) {
            assert.match(item[key], /^static\/tabbar\/.+\.png$/);
            const icon = readFileSync(resolve(root, `src/${item[key]}`));
            assert.deepEqual(icon.subarray(0, 8), pngSignature);
            const png = readIcon(item[key]);
            assert.equal(png.width, 81, `${item[key]} 宽度应为 81`);
            assert.equal(png.height, 81, `${item[key]} 高度应为 81`);
        }
    }
});

test("选中态带暖色底块与墨黑描边，占比充足", () => {
    for (const item of pagesConfig.tabBar.list) {
        const png = readIcon(item.selectedIconPath);
        let yellowPixels = 0;
        let inkPixels = 0;
        let accentPixels = 0;
        let minX = png.width;
        let maxX = -1;
        let minY = png.height;
        let maxY = -1;

        eachOpaquePixel(png, ({ x, y, red, green, blue }) => {
            const isYellow = red > 225 && green > 180 && blue < 120;
            const isInk = red < 70 && green < 70 && blue < 70;
            const isAccent =
                (red > 220 && green < 130 && blue < 120) ||
                (red > 240 && green > 230 && blue > 215);
            if (isYellow) yellowPixels += 1;
            if (isInk) inkPixels += 1;
            if (isAccent) accentPixels += 1;
            if (isYellow || isInk) {
                minX = Math.min(minX, x);
                maxX = Math.max(maxX, x);
                minY = Math.min(minY, y);
                maxY = Math.max(maxY, y);
            }
        });

        assert.ok(
            yellowPixels >= 300,
            `${item.text} 选中态暖色底块像素不足（${yellowPixels}）`,
        );
        assert.ok(
            inkPixels >= 400,
            `${item.text} 选中态墨黑描边/阴影像素不足（${inkPixels}）`,
        );
        assert.ok(
            accentPixels >= 30,
            `${item.text} 选中态缺少珊瑚红/奶油白点缀（${accentPixels}）`,
        );
        assert.ok(
            maxX - minX + 1 >= 54 && maxY - minY + 1 >= 54,
            `${item.text} 选中态贴纸底块尺寸不足（${maxX - minX + 1}×${maxY - minY + 1}）`,
        );
    }
});

test("未选中态是暖灰单色线稿：无彩色像素、面积适中", () => {
    for (const item of pagesConfig.tabBar.list) {
        const png = readIcon(item.iconPath);
        let grayPixels = 0;
        let opaquePixels = 0;
        let coloredPixels = 0;
        let minX = png.width;
        let maxX = -1;
        let minY = png.height;
        let maxY = -1;

        eachOpaquePixel(png, ({ x, y, red, green, blue }) => {
            opaquePixels += 1;
            const isGray =
                Math.abs(red - 0x74) < 30 &&
                Math.abs(green - 0x6e) < 30 &&
                Math.abs(blue - 0x68) < 30;
            if (isGray) grayPixels += 1;
            if (red > 190 || Math.abs(red - green) > 24 || Math.abs(green - blue) > 24) {
                coloredPixels += 1;
            }
            minX = Math.min(minX, x);
            maxX = Math.max(maxX, x);
            minY = Math.min(minY, y);
            maxY = Math.max(maxY, y);
        });

        assert.ok(
            grayPixels >= 700,
            `${item.text} 未选中态暖灰线稿像素不足（${grayPixels}）`,
        );
        assert.equal(
            coloredPixels,
            0,
            `${item.text} 未选中态不应出现彩色像素（${coloredPixels}）`,
        );
        assert.ok(
            opaquePixels >= 500 && opaquePixels <= 4000,
            `${item.text} 未选中态线稿面积异常（${opaquePixels}）`,
        );
        assert.ok(
            maxX - minX + 1 >= 40 && maxY - minY + 1 >= 40,
            `${item.text} 未选中态线稿过小（${maxX - minX + 1}×${maxY - minY + 1}）`,
        );
    }
});

test("选中态与未选中态图标明显不同", () => {
    for (const item of pagesConfig.tabBar.list) {
        const off = readIcon(item.iconPath);
        const on = readIcon(item.selectedIconPath);
        let diffPixels = 0;
        let selectedColored = 0;
        for (let i = 0; i < off.data.length; i += 4) {
            if (
                off.data[i] !== on.data[i] ||
                off.data[i + 1] !== on.data[i + 1] ||
                off.data[i + 2] !== on.data[i + 2] ||
                off.data[i + 3] !== on.data[i + 3]
            ) {
                diffPixels += 1;
            }
            if (on.data[i + 3] > 180) {
                const red = on.data[i];
                const green = on.data[i + 1];
                const blue = on.data[i + 2];
                if (
                    red > 190 ||
                    Math.abs(red - green) > 24 ||
                    Math.abs(green - blue) > 24
                ) {
                    selectedColored += 1;
                }
            }
        }
        assert.ok(
            diffPixels >= 500,
            `${item.text} 选中态与未选中态差异过小（${diffPixels}）`,
        );
        assert.ok(
            selectedColored >= 800,
            `${item.text} 选中态缺少彩色彩块（${selectedColored}）`,
        );
    }
});
