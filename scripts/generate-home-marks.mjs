/**
 * generate-home-marks — 生成首页黄卡右上角的两个黄色感叹号「!!」贴纸 PNG
 *
 * 设计稿（1024 宽）中这两个「!」独立悬在黄卡右上角、仓鼠头顶上方：
 * 一个偏大（左侧）、一个偏小（右侧），都是上宽下窄的圆头笔画 + 圆点，
 * 饱和黄 #FED054 填充 + 奶油色贴纸描边 #FDF6E6。
 * 这里用有向距离场（SDF）在 4x 超采样下绘制，输出 2px/rpx 的透明底 PNG。
 *
 * 运行：node scripts/generate-home-marks.mjs
 * 产物：src/static/home-art/hero_marks.png
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";

const ROOT = resolve(import.meta.dirname, "..");
const OUTPUT_PATH = resolve(ROOT, "src/static/home-art/hero_marks.png");

/** 画布逻辑尺寸（rpx），对应设计稿 rpx 区域 (532,66)-(610,150) */
const CANVAS_W = 78;
const CANVAS_H = 84;
/** 输出密度：2px / rpx（展示 78×84rpx，即 4x 屏密度） */
const PIXELS_PER_RPX = 2;
/** 超采样倍数 */
const SUPERSAMPLE = 4;
/** 贴纸描边厚度（rpx） */
const HALO = 3;

const FILL = [254, 208, 84]; // #FED054 饱和黄
const HALO_COLOR = [253, 246, 230]; // #FDF6E6 奶油贴纸描边

/**
 * 形状（rpx，坐标相对画布左上角）
 * 数值由设计稿逐行量出：
 * - 左「!」：上宽约 28rpx、下宽约 15rpx、长约 53rpx，圆点 14×9rpx
 * - 右「!」：上宽约 22rpx、下宽约 13rpx、长约 40rpx，圆点 11×10rpx
 */
const LEFT_BAR = { tx: 24, ty: 20, tr: 14, bx: 15, by: 51, br: 7.5 };
const RIGHT_BAR = { tx: 61, ty: 38, tr: 11, bx: 46, by: 61, br: 6.5 };
const LEFT_DOT = { cx: 13, cy: 68.5, rx: 7.2, ry: 4.5, corner: 4, rotDeg: 12 };
const RIGHT_DOT = { cx: 34.5, cy: 72.5, rx: 5.5, ry: 5.2, corner: 3.5, rotDeg: 25 };

function taperedCapsuleDistance(px, py, shape) {
    const vx = shape.bx - shape.tx;
    const vy = shape.by - shape.ty;
    const wx = px - shape.tx;
    const wy = py - shape.ty;
    const lengthSquared = vx * vx + vy * vy;
    const t = lengthSquared
        ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lengthSquared))
        : 0;
    const qx = shape.tx + t * vx;
    const qy = shape.ty + t * vy;
    const radius = shape.tr + (shape.br - shape.tr) * t;
    return Math.hypot(px - qx, py - qy) - radius;
}

function roundedRectDistance(px, py, box) {
    const rad = (box.rotDeg * Math.PI) / 180;
    const dx = px - box.cx;
    const dy = py - box.cy;
    const lx = dx * Math.cos(rad) + dy * Math.sin(rad);
    const ly = -dx * Math.sin(rad) + dy * Math.cos(rad);
    const qx = Math.abs(lx) - (box.rx - box.corner);
    const qy = Math.abs(ly) - (box.ry - box.corner);
    return (
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
        Math.min(Math.max(qx, qy), 0) -
        box.corner
    );
}

function shapeDistance(px, py) {
    return Math.min(
        taperedCapsuleDistance(px, py, LEFT_BAR),
        taperedCapsuleDistance(px, py, RIGHT_BAR),
        roundedRectDistance(px, py, LEFT_DOT),
        roundedRectDistance(px, py, RIGHT_DOT),
    );
}

function render() {
    const outW = CANVAS_W * PIXELS_PER_RPX;
    const outH = CANVAS_H * PIXELS_PER_RPX;
    const samples = SUPERSAMPLE * SUPERSAMPLE;
    const sampleStep = 1 / (PIXELS_PER_RPX * SUPERSAMPLE);
    const png = new PNG({ width: outW, height: outH });

    for (let y = 0; y < outH; y += 1) {
        for (let x = 0; x < outW; x += 1) {
            let alphaSum = 0;
            let redSum = 0;
            let greenSum = 0;
            let blueSum = 0;
            for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
                for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
                    const rx = (x * SUPERSAMPLE + sx + 0.5) * sampleStep;
                    const ry = (y * SUPERSAMPLE + sy + 0.5) * sampleStep;
                    const distance = shapeDistance(rx, ry);
                    let color = null;
                    if (distance <= 0) {
                        color = FILL;
                    } else if (distance <= HALO) {
                        color = HALO_COLOR;
                    }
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
console.log(`hero_marks.png -> ${OUTPUT_PATH}`);
