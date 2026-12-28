/**
 * generate-home-rainbow-icon — 生成首页「今日选项 · 心情卡」方版彩虹贴纸图标
 *
 * 首页其它入口图标（sun/bed/planet/chart/trophy/calendar）都是粗墨黑描边、
 * 高饱和平涂的贴纸风方版图标；原 ICON_RAINBOW_SRC（75×48 横版、细线淡彩）
 * 不适合同排展示，且 daily 诊断屏在用不能改。这里程序化生成一枚方版彩虹：
 * 6 色带半圆拱 + 底部两朵白云，墨黑粗描边（线宽与现有图标一致）。
 *
 * 运行：node scripts/generate-home-rainbow-icon.mjs
 * 产物：src/static/home-art/icon_rainbow_square.png
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";

const ROOT = resolve(import.meta.dirname, "..");
const OUTPUT_PATH = resolve(ROOT, "src/static/home-art/icon_rainbow_square.png");

/** 画布 132×132 px（展示 84rpx，4x 屏下略有余量） */
const SIZE = 132;
const SUPERSAMPLE = 4;

const INK = [26, 26, 26]; // #1a1a1a 墨黑描边（与 icon_sun / icon_calendar 一致）
const CLOUD = [255, 255, 255];
/** 彩虹色带，外圈 → 内圈 */
const BANDS = [
    [255, 90, 78], // #FF5A4E 红
    [255, 159, 67], // #FF9F43 橙
    [255, 211, 78], // #FFD34E 黄
    [53, 201, 122], // #35C97A 绿
    [63, 169, 255], // #3FA9FF 蓝
    [138, 107, 255], // #8A6BFF 紫
];

const CX = 66;
const CY = 90;
const R_OUT = 56;
const R_IN = 22;
const OUTLINE = 7;

/** 两朵白云（圆并集），左右对称 */
const CLOUD_CIRCLES = [
    // 左云
    [21, 98, 11],
    [33, 92, 13],
    [45, 99, 11],
    [29, 104, 11],
    [41, 104, 9],
    // 右云
    [111, 98, 11],
    [99, 92, 13],
    [87, 99, 11],
    [103, 104, 11],
    [91, 104, 9],
];

function archSdf(px, py) {
    const dx = px - CX;
    const dy = py - CY;
    const r = Math.hypot(dx, dy);
    const mid = (R_OUT + R_IN) / 2;
    const half = (R_OUT - R_IN) / 2;
    const ring = Math.abs(r - mid) - half;
    // 只保留上半圆（y <= CY）；下半部分由云朵遮挡
    return Math.max(ring, dy);
}

function cloudSdf(px, py) {
    let best = Infinity;
    for (const [cx, cy, radius] of CLOUD_CIRCLES) {
        const d = Math.hypot(px - cx, py - cy) - radius;
        if (d < best) best = d;
    }
    return best;
}

function bandColor(px, py) {
    const r = Math.hypot(px - CX, py - CY);
    const t = (r - R_IN) / (R_OUT - R_IN);
    // t=1 在最外圈 → 红；t=0 在最内圈 → 紫
    const idx = Math.min(
        BANDS.length - 1,
        Math.max(0, Math.floor((1 - t) * BANDS.length)),
    );
    return BANDS[idx];
}

function sample(px, py) {
    const arch = archSdf(px, py);
    const cloud = cloudSdf(px, py);
    if (cloud <= 0) return CLOUD;
    if (cloud <= OUTLINE) return INK;
    if (arch <= 0) return bandColor(px, py);
    if (arch <= OUTLINE) return INK;
    return null;
}

function render() {
    const outW = SIZE;
    const outH = SIZE;
    const samples = SUPERSAMPLE * SUPERSAMPLE;
    const step = 1 / SUPERSAMPLE;
    const png = new PNG({ width: outW, height: outH });

    for (let y = 0; y < outH; y += 1) {
        for (let x = 0; x < outW; x += 1) {
            let alphaSum = 0;
            let redSum = 0;
            let greenSum = 0;
            let blueSum = 0;
            for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
                for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
                    const px = x + (sx + 0.5) * step;
                    const py = y + (sy + 0.5) * step;
                    const color = sample(px, py);
                    if (color) {
                        alphaSum += 1;
                        redSum += color[0];
                        greenSum += color[1];
                        blueSum += color[2];
                    }
                }
            }
            const offset = (y * outW + x) * 4;
            png.data[offset + 3] = Math.round((alphaSum / samples) * 255);
            if (alphaSum > 0) {
                png.data[offset] = Math.round(redSum / alphaSum);
                png.data[offset + 1] = Math.round(greenSum / alphaSum);
                png.data[offset + 2] = Math.round(blueSum / alphaSum);
            }
        }
    }
    return PNG.sync.write(png, { deflateLevel: 9 });
}

mkdirSync(resolve(ROOT, "src/static/home-art"), { recursive: true });
writeFileSync(OUTPUT_PATH, render());
console.log(`icon_rainbow_square.png -> ${OUTPUT_PATH}`);
