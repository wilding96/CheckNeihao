/**
 * generate-play-icons — 生成趣味小互动第一轮的 6 张图标（程序化 SDF 贴纸风）
 *
 * 首页入口（132×132）：
 *   src/static/home-art/icon_locker.png         烦恼寄存柜
 *   src/static/home-art/icon_weather_bottle.png 情绪天气瓶
 *   src/static/home-art/icon_popup.png          脑内弹窗拦截器
 * 释放器机制（80×80，对齐现有 mech-*.png）：
 *   src/static/release/mech-paper.png           撕纸团
 *   src/static/release/mech-bug.png             拍扁 bug
 *   src/static/release/mech-balloon.png         戳气球
 *
 * 墨线 #24201F + 奶油/珊瑚/暖黄平涂，和现有图标同一套贴纸风。
 * 运行：node scripts/generate-play-icons.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";

const ROOT = resolve(import.meta.dirname, "..");

const INK = [36, 32, 31]; // #24201F
const WHITE = [255, 253, 248];
const CREAM = [255, 246, 229];
const YELLOW = [255, 211, 78];
const CORAL = [255, 102, 89];
const PINK = [255, 184, 200];
const SKY = [232, 246, 255];
const BLUE = [125, 184, 240];
const BROWN = [200, 155, 106];

const SUPERSAMPLE = 4;

// ── 基础图元（坐标 0..100，返回 (x, y) => [r,g,b] | null）──
const circle = (cx, cy, r, color) => (x, y) =>
    Math.hypot(x - cx, y - cy) <= r ? color : null;

const ellipse = (cx, cy, rx, ry, color) => (x, y) => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1 ? color : null;
};

const rrect = (cx, cy, hw, hh, r, color) => (x, y) => {
    const qx = Math.abs(x - cx) - (hw - r);
    const qy = Math.abs(y - cy) - (hh - r);
    const dx = Math.max(qx, 0);
    const dy = Math.max(qy, 0);
    const d = Math.hypot(dx, dy) + Math.min(Math.max(qx, qy), 0) - r;
    return d <= 0 ? color : null;
};

const capsule = (x1, y1, x2, y2, hw, color) => (x, y) => {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = vx * vx + vy * vy || 1;
    let t = ((x - x1) * vx + (y - y1) * vy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = x1 + vx * t;
    const py = y1 + vy * t;
    return Math.hypot(x - px, y - py) <= hw ? color : null;
};

const compose = (...ops) => (x, y) => {
    let color = null;
    for (const op of ops) {
        const next = op(x, y);
        if (next) color = next;
    }
    return color;
};

// ── 图标定义（0..100 坐标系，先画底层再画上层）──

const lockerIcon = compose(
    // 柜体
    rrect(50, 52, 36, 42, 12, INK),
    rrect(50, 52, 32, 38, 8, CREAM),
    // 上层柜门（暖黄）
    rrect(50, 30, 27, 12, 5, YELLOW),
    capsule(50, 26, 50, 34, 2, INK),
    // 隔板
    capsule(23, 48, 77, 48, 1.8, INK),
    // 下层抽屉拉手
    capsule(38, 75, 62, 75, 3, INK),
    capsule(40, 75, 60, 75, 1.4, CREAM),
    // 柜门锁（珊瑚圆锁）
    circle(50, 62, 11, INK),
    circle(50, 62, 8, CORAL),
    circle(50, 60, 2.6, INK),
    capsule(50, 61, 50, 65, 1.5, INK),
    // 柜脚
    rrect(26, 95, 7, 3, 2, INK),
    rrect(74, 95, 7, 3, 2, INK),
);

const weatherBottleIcon = compose(
    // 瓶塞
    rrect(50, 9, 9, 6, 3, INK),
    rrect(50, 9, 6.5, 3.8, 2, BROWN),
    // 瓶颈
    rrect(50, 22, 10, 10, 4, INK),
    rrect(50, 22, 7, 8, 2.5, SKY),
    // 瓶身
    rrect(50, 62, 30, 32, 22, INK),
    rrect(50, 62, 26, 28, 18, SKY),
    // 太阳
    circle(42, 62, 12, INK),
    circle(42, 62, 9, YELLOW),
    // 小云（先墨线后白填充）
    circle(63, 74, 8, INK),
    circle(73, 77, 6, INK),
    circle(56, 78, 6, INK),
    circle(63, 74, 5.6, WHITE),
    circle(73, 77, 3.9, WHITE),
    circle(56, 78, 3.9, WHITE),
    // 玻璃高光
    capsule(31, 50, 31, 66, 2.2, WHITE),
);

const popupIcon = compose(
    // 窗口
    rrect(50, 50, 40, 34, 10, INK),
    rrect(50, 50, 36, 30, 7, WHITE),
    // 标题栏（暖黄 + 三个墨点）
    rrect(50, 28, 32, 5.5, 4, YELLOW),
    circle(23, 28, 2.1, INK),
    circle(30, 28, 2.1, INK),
    circle(37, 28, 2.1, INK),
    capsule(15, 38, 85, 38, 1.5, INK),
    // 大 ✕
    capsule(49, 55, 71, 77, 5.6, INK),
    capsule(71, 55, 49, 77, 5.6, INK),
    capsule(49, 55, 71, 77, 2.8, CORAL),
    capsule(71, 55, 49, 77, 2.8, CORAL),
);

const paperIcon = compose(
    // 纸片
    rrect(50, 50, 28, 34, 6, INK),
    rrect(50, 50, 24, 30, 3, CREAM),
    // 锯齿撕线
    capsule(48, 23, 48, 29, 2, INK),
    capsule(52, 29, 52, 35, 2, INK),
    capsule(48, 35, 48, 41, 2, INK),
    capsule(52, 41, 52, 47, 2, INK),
    capsule(48, 47, 48, 53, 2, INK),
    capsule(52, 53, 52, 59, 2, INK),
    capsule(48, 59, 48, 65, 2, INK),
    capsule(52, 65, 52, 71, 2, INK),
    capsule(48, 71, 48, 77, 2, INK),
    // 纸上的字迹
    capsule(30, 38, 41, 38, 2.4, INK),
    capsule(30, 50, 41, 50, 2.4, INK),
    capsule(30, 62, 40, 62, 2.4, INK),
    capsule(59, 38, 70, 38, 2.4, INK),
    capsule(59, 50, 70, 50, 2.4, INK),
    capsule(59, 62, 73, 62, 2.4, INK),
);

const bugIcon = compose(
    // 腿
    capsule(30, 48, 16, 40, 3, INK),
    capsule(28, 56, 12, 56, 3, INK),
    capsule(30, 64, 16, 72, 3, INK),
    capsule(70, 48, 84, 40, 3, INK),
    capsule(72, 56, 88, 56, 3, INK),
    capsule(70, 64, 84, 72, 3, INK),
    // 触角
    capsule(40, 26, 32, 14, 2.6, INK),
    capsule(60, 26, 68, 14, 2.6, INK),
    circle(31, 12, 3, INK),
    circle(69, 12, 3, INK),
    // 身体
    ellipse(50, 54, 22, 20, INK),
    ellipse(50, 54, 18, 16, CORAL),
    // 头
    circle(50, 28, 12, INK),
    circle(50, 28, 9, YELLOW),
    circle(45, 27, 2.2, INK),
    circle(55, 27, 2.2, INK),
    // 背上的点
    circle(40, 54, 3, INK),
    circle(60, 54, 3, INK),
);

const balloonIcon = compose(
    // 绳子
    capsule(50, 66, 54, 74, 2, INK),
    capsule(54, 74, 50, 82, 2, INK),
    capsule(50, 82, 54, 91, 2, INK),
    // 气球结
    circle(50, 63, 5, INK),
    circle(50, 63, 2.4, CORAL),
    // 气球
    ellipse(50, 35, 24, 28, INK),
    ellipse(50, 35, 20, 24, CORAL),
    ellipse(40, 26, 4.5, 7, WHITE),
    circle(62, 44, 3, PINK),
);

// ── 渲染 ──
function renderIcon(size, render) {
    const png = new PNG({ width: size, height: size });
    const samples = SUPERSAMPLE * SUPERSAMPLE;
    const step = 1 / SUPERSAMPLE;
    const scale = size / 100;
    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            let alphaSum = 0;
            let rSum = 0;
            let gSum = 0;
            let bSum = 0;
            for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
                for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
                    const px = (x + (sx + 0.5) * step) / scale;
                    const py = (y + (sy + 0.5) * step) / scale;
                    const color = render(px, py);
                    if (color) {
                        alphaSum += 1;
                        rSum += color[0];
                        gSum += color[1];
                        bSum += color[2];
                    }
                }
            }
            const offset = (y * size + x) * 4;
            png.data[offset + 3] = Math.round((alphaSum / samples) * 255);
            if (alphaSum > 0) {
                png.data[offset] = Math.round(rSum / alphaSum);
                png.data[offset + 1] = Math.round(gSum / alphaSum);
                png.data[offset + 2] = Math.round(bSum / alphaSum);
            }
        }
    }
    return PNG.sync.write(png, { deflateLevel: 9 });
}

const outputs = [
    ["src/static/home-art/icon_locker.png", 132, lockerIcon],
    ["src/static/home-art/icon_weather_bottle.png", 132, weatherBottleIcon],
    ["src/static/home-art/icon_popup.png", 132, popupIcon],
    ["src/static/release/mech-paper.png", 80, paperIcon],
    ["src/static/release/mech-bug.png", 80, bugIcon],
    ["src/static/release/mech-balloon.png", 80, balloonIcon],
];

for (const [rel, size, render] of outputs) {
    const out = resolve(ROOT, rel);
    mkdirSync(resolve(out, ".."), { recursive: true });
    writeFileSync(out, renderIcon(size, render));
    console.log(`${rel} (${size}x${size})`);
}
