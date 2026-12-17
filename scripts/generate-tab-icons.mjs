import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";

const ROOT = resolve(import.meta.dirname, "..");
const OUTPUT_DIR = resolve(ROOT, "src/static/tabbar");
const SIZE = 81;
const SCALE = 4;
const WORK_SIZE = SIZE * SCALE;

const COLORS = {
    inactive: "#746E68",
    activeIcon: "#FFFCF7",
    active: "#CC4B37",
    shadow: "#933427",
};

function parseColor(hex) {
    return {
        r: Number.parseInt(hex.slice(1, 3), 16),
        g: Number.parseInt(hex.slice(3, 5), 16),
        b: Number.parseInt(hex.slice(5, 7), 16),
        a: 255,
    };
}

function roundedRectDistance(x, y, box) {
    const radius = box.radius;
    const halfWidth = box.width / 2;
    const halfHeight = box.height / 2;
    const centerX = box.x + halfWidth;
    const centerY = box.y + halfHeight;
    const dx = Math.abs(x - centerX) - halfWidth + radius;
    const dy = Math.abs(y - centerY) - halfHeight + radius;
    return (
        Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) +
        Math.min(Math.max(dx, dy), 0) -
        radius
    );
}

function segmentDistance(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const lengthSquared = vx * vx + vy * vy;
    const t = lengthSquared
        ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lengthSquared))
        : 0;
    return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function renderIcon(drawShapes) {
    const highResolution = Buffer.alloc(WORK_SIZE * WORK_SIZE * 4);

    const paint = (x, y, color) => {
        if (x < 0 || y < 0 || x >= WORK_SIZE || y >= WORK_SIZE) return;
        const offset = (y * WORK_SIZE + x) * 4;
        highResolution[offset] = color.r;
        highResolution[offset + 1] = color.g;
        highResolution[offset + 2] = color.b;
        highResolution[offset + 3] = color.a;
    };

    const fillRoundedRect = (box, color) => {
        const minX = Math.floor(box.x * SCALE);
        const maxX = Math.ceil((box.x + box.width) * SCALE);
        const minY = Math.floor(box.y * SCALE);
        const maxY = Math.ceil((box.y + box.height) * SCALE);
        for (let y = minY; y < maxY; y += 1) {
            for (let x = minX; x < maxX; x += 1) {
                const px = (x + 0.5) / SCALE;
                const py = (y + 0.5) / SCALE;
                if (roundedRectDistance(px, py, box) <= 0) {
                    paint(x, y, color);
                }
            }
        }
    };

    const strokeRoundedRect = (box, thickness, color) => {
        const minX = Math.floor(box.x * SCALE);
        const maxX = Math.ceil((box.x + box.width) * SCALE);
        const minY = Math.floor(box.y * SCALE);
        const maxY = Math.ceil((box.y + box.height) * SCALE);
        for (let y = minY; y < maxY; y += 1) {
            for (let x = minX; x < maxX; x += 1) {
                const px = (x + 0.5) / SCALE;
                const py = (y + 0.5) / SCALE;
                if (
                    Math.abs(roundedRectDistance(px, py, box)) <=
                    thickness / 2
                ) {
                    paint(x, y, color);
                }
            }
        }
    };

    const strokeCircle = (cx, cy, radius, thickness, color) => {
        const minX = Math.floor((cx - radius - thickness) * SCALE);
        const maxX = Math.ceil((cx + radius + thickness) * SCALE);
        const minY = Math.floor((cy - radius - thickness) * SCALE);
        const maxY = Math.ceil((cy + radius + thickness) * SCALE);
        for (let y = minY; y < maxY; y += 1) {
            for (let x = minX; x < maxX; x += 1) {
                const px = (x + 0.5) / SCALE;
                const py = (y + 0.5) / SCALE;
                if (
                    Math.abs(Math.hypot(px - cx, py - cy) - radius) <=
                    thickness / 2
                ) {
                    paint(x, y, color);
                }
            }
        }
    };

    const drawLine = (x1, y1, x2, y2, thickness, color) => {
        const minX = Math.floor((Math.min(x1, x2) - thickness) * SCALE);
        const maxX = Math.ceil((Math.max(x1, x2) + thickness) * SCALE);
        const minY = Math.floor((Math.min(y1, y2) - thickness) * SCALE);
        const maxY = Math.ceil((Math.max(y1, y2) + thickness) * SCALE);
        for (let y = minY; y < maxY; y += 1) {
            for (let x = minX; x < maxX; x += 1) {
                const px = (x + 0.5) / SCALE;
                const py = (y + 0.5) / SCALE;
                if (
                    segmentDistance(px, py, x1, y1, x2, y2) <=
                    thickness / 2
                ) {
                    paint(x, y, color);
                }
            }
        }
    };

    drawShapes({
        fillRoundedRect,
        strokeRoundedRect,
        strokeCircle,
        drawLine,
    });

    const png = new PNG({ width: SIZE, height: SIZE });
    for (let y = 0; y < SIZE; y += 1) {
        for (let x = 0; x < SIZE; x += 1) {
            let alphaSum = 0;
            let redSum = 0;
            let greenSum = 0;
            let blueSum = 0;
            for (let sy = 0; sy < SCALE; sy += 1) {
                for (let sx = 0; sx < SCALE; sx += 1) {
                    const offset =
                        (((y * SCALE + sy) * WORK_SIZE + x * SCALE + sx) * 4);
                    const alpha = highResolution[offset + 3];
                    alphaSum += alpha;
                    redSum += highResolution[offset] * alpha;
                    greenSum += highResolution[offset + 1] * alpha;
                    blueSum += highResolution[offset + 2] * alpha;
                }
            }
            const outputOffset = (y * SIZE + x) * 4;
            png.data[outputOffset + 3] = Math.round(
                alphaSum / (SCALE * SCALE),
            );
            if (alphaSum > 0) {
                png.data[outputOffset] = Math.round(redSum / alphaSum);
                png.data[outputOffset + 1] = Math.round(greenSum / alphaSum);
                png.data[outputOffset + 2] = Math.round(blueSum / alphaSum);
            }
        }
    }
    return PNG.sync.write(png);
}

function drawFlask({ strokeCircle, drawLine }, color) {
    // 瓶口
    drawLine(32, 19, 49, 19, 5, color);
    // 瓶颈
    drawLine(32, 19, 32, 31, 5, color);
    drawLine(49, 19, 49, 31, 5, color);
    // 瓶身斜边（三角烧瓶）
    drawLine(32, 31, 20, 57, 5, color);
    drawLine(49, 31, 61, 57, 5, color);
    // 瓶底
    drawLine(20, 57, 61, 57, 5, color);
    // 液面
    drawLine(24, 48, 57, 48, 4.5, color);
    // 气泡
    strokeCircle(34, 53, 3, 3, color);
    strokeCircle(47, 53, 2.4, 3, color);
}

function drawCatHead({ strokeCircle, drawLine }, color) {
    // 猫头轮廓
    strokeCircle(40.5, 45, 21, 5, color);
    // 双耳（左耳 / 右耳）
    drawLine(23, 33, 17, 13, 5, color);
    drawLine(17, 13, 36, 23, 5, color);
    drawLine(58, 33, 64, 13, 5, color);
    drawLine(64, 13, 45, 23, 5, color);
    // 双眼
    strokeCircle(32, 44, 2.4, 4.5, color);
    strokeCircle(49, 44, 2.4, 4.5, color);
    // 小嘴
    drawLine(37, 52, 40.5, 55.5, 3.5, color);
    drawLine(44, 52, 40.5, 55.5, 3.5, color);
}

function saveIcon(name, iconDrawer, active) {
    const iconColor = parseColor(active ? COLORS.activeIcon : COLORS.inactive);
    const activeColor = parseColor(COLORS.active);
    const shadowColor = parseColor(COLORS.shadow);
    const png = renderIcon((shapes) => {
        if (active) {
            shapes.fillRoundedRect(
                { x: 7, y: 11, width: 69, height: 60, radius: 16 },
                shadowColor,
            );
            shapes.fillRoundedRect(
                { x: 5, y: 9, width: 69, height: 60, radius: 16 },
                activeColor,
            );
        }
        iconDrawer(shapes, iconColor);
    });
    const suffix = active ? "-active" : "";
    const outputPath = resolve(OUTPUT_DIR, `${name}${suffix}.png`);
    writeFileSync(outputPath, png);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
saveIcon("lab", drawFlask, false);
saveIcon("lab", drawFlask, true);
saveIcon("my", drawCatHead, false);
saveIcon("my", drawCatHead, true);
