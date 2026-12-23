// 已停用：2026-12 起底栏图标改用 owner 1223 切图（src/static/tabbar/ 下的 4 张 PNG）。
// 重跑本脚本会覆盖切图，请勿再运行；仅保留作历史参考。
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PNG } from "pngjs";

/**
 * 底栏 tab 图标生成脚本（81×81 透明底 PNG，4× 超采样）。
 *
 * 新设计规范（对齐心情卡 / 首页贴纸风）：
 * - 未选中：暖灰 #746E68 单色手绘线稿，白底上清晰，不铺色块
 * - 选中：暖黄 #FFD34E 圆角贴纸底块（粗墨黑描边 + 右下错位硬阴影 + 微旋转），
 *   图案墨黑粗线 + 珊瑚红 / 奶油白点缀
 * - 实验室 = 手绘烧瓶 + 气泡 + 小星星；心情卡 = 橘猫头（wink）
 *
 * 运行：node scripts/generate-tab-icons.mjs
 */

const ROOT = resolve(import.meta.dirname, "..");
const OUTPUT_DIR = resolve(ROOT, "src/static/tabbar");
const SIZE = 81;
const SCALE = 4;
const WORK_SIZE = SIZE * SCALE;

const COLORS = {
    inactive: "#746E68",
    ink: "#24201F",
    yellow: "#FFD34E",
    coral: "#FF6659",
    cream: "#FFF6EA",
    cat: "#F5A64B",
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

function pointInPolygon(x, y, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        const intersect =
            yi > y !== yj > y &&
            x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
        if (intersect) inside = !inside;
    }
    return inside;
}

function polylineDistance(px, py, points, closed) {
    let best = Infinity;
    for (let i = 0; i < points.length - 1; i += 1) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[i + 1];
        best = Math.min(best, segmentDistance(px, py, x1, y1, x2, y2));
    }
    if (closed) {
        const [x1, y1] = points[points.length - 1];
        const [x2, y2] = points[0];
        best = Math.min(best, segmentDistance(px, py, x1, y1, x2, y2));
    }
    return best;
}

function boundsOfPoints(points) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of points) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
    }
    return { minX, minY, maxX, maxY };
}

function ellipsePoints(cx, cy, rx, ry, steps = 40) {
    const points = [];
    for (let i = 0; i < steps; i += 1) {
        const angle = (i / steps) * Math.PI * 2;
        points.push([cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry]);
    }
    points.push(points[0]);
    return points;
}

function createRenderer() {
    const buffer = Buffer.alloc(WORK_SIZE * WORK_SIZE * 4);
    let transform = { cx: 0, cy: 0, cos: 1, sin: 0, dx: 0, dy: 0 };

    const paint = (x, y, color) => {
        if (x < 0 || y < 0 || x >= WORK_SIZE || y >= WORK_SIZE) return;
        const offset = (y * WORK_SIZE + x) * 4;
        buffer[offset] = color.r;
        buffer[offset + 1] = color.g;
        buffer[offset + 2] = color.b;
        buffer[offset + 3] = color.a;
    };

    const toGlobal = (x, y) => {
        const rx = x - transform.cx;
        const ry = y - transform.cy;
        return [
            transform.cx +
                transform.cos * rx -
                transform.sin * ry +
                transform.dx,
            transform.cy +
                transform.sin * rx +
                transform.cos * ry +
                transform.dy,
        ];
    };

    const toLocal = (x, y) => {
        const gx = x - transform.cx - transform.dx;
        const gy = y - transform.cy - transform.dy;
        return [
            transform.cx + transform.cos * gx + transform.sin * gy,
            transform.cy - transform.sin * gx + transform.cos * gy,
        ];
    };

    const rasterize = (box, predicate, color) => {
        const corners = [
            toGlobal(box.minX, box.minY),
            toGlobal(box.maxX, box.minY),
            toGlobal(box.maxX, box.maxY),
            toGlobal(box.minX, box.maxY),
        ];
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const [x, y] of corners) {
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
        }
        const startX = Math.max(0, Math.floor(minX * SCALE) - 1);
        const endX = Math.min(WORK_SIZE, Math.ceil(maxX * SCALE) + 1);
        const startY = Math.max(0, Math.floor(minY * SCALE) - 1);
        const endY = Math.min(WORK_SIZE, Math.ceil(maxY * SCALE) + 1);
        for (let y = startY; y < endY; y += 1) {
            for (let x = startX; x < endX; x += 1) {
                const [lx, ly] = toLocal((x + 0.5) / SCALE, (y + 0.5) / SCALE);
                if (lp_ok(lx, ly, box) && predicate(lx, ly)) {
                    paint(x, y, color);
                }
            }
        }
    };

    const lp_ok = (x, y, box) =>
        x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY;

    const renderer = {
        transform: { ...transform },

        rotate(angleDeg, cx, cy, dx, dy, draw) {
            const previous = transform;
            const radians = (angleDeg * Math.PI) / 180;
            transform = {
                cx,
                cy,
                cos: Math.cos(radians),
                sin: Math.sin(radians),
                dx,
                dy,
            };
            draw();
            transform = previous;
        },

        fillRoundedRect(box, color) {
            rasterize(
                {
                    minX: box.x - 0.5,
                    maxX: box.x + box.width + 0.5,
                    minY: box.y - 0.5,
                    maxY: box.y + box.height + 0.5,
                },
                (x, y) => roundedRectDistance(x, y, box) <= 0,
                color,
            );
        },

        strokeRoundedRect(box, thickness, color) {
            rasterize(
                {
                    minX: box.x - thickness,
                    maxX: box.x + box.width + thickness,
                    minY: box.y - thickness,
                    maxY: box.y + box.height + thickness,
                },
                (x, y) =>
                    Math.abs(roundedRectDistance(x, y, box)) <= thickness / 2,
                color,
            );
        },

        fillCircle(cx, cy, radius, color) {
            rasterize(
                {
                    minX: cx - radius - 0.5,
                    maxX: cx + radius + 0.5,
                    minY: cy - radius - 0.5,
                    maxY: cy + radius + 0.5,
                },
                (x, y) => Math.hypot(x - cx, y - cy) <= radius,
                color,
            );
        },

        strokeCircle(cx, cy, radius, thickness, color) {
            rasterize(
                {
                    minX: cx - radius - thickness,
                    maxX: cx + radius + thickness,
                    minY: cy - radius - thickness,
                    maxY: cy + radius + thickness,
                },
                (x, y) =>
                    Math.abs(Math.hypot(x - cx, y - cy) - radius) <=
                    thickness / 2,
                color,
            );
        },

        fillEllipse(cx, cy, rx, ry, color) {
            rasterize(
                {
                    minX: cx - rx - 0.5,
                    maxX: cx + rx + 0.5,
                    minY: cy - ry - 0.5,
                    maxY: cy + ry + 0.5,
                },
                (x, y) =>
                    ((x - cx) * (x - cx)) / (rx * rx) +
                        ((y - cy) * (y - cy)) / (ry * ry) <=
                    1,
                color,
            );
        },

        fillPolygon(points, color) {
            const { minX, minY, maxX, maxY } = boundsOfPoints(points);
            rasterize(
                {
                    minX: minX - 0.5,
                    maxX: maxX + 0.5,
                    minY: minY - 0.5,
                    maxY: maxY + 0.5,
                },
                (x, y) => pointInPolygon(x, y, points),
                color,
            );
        },

        strokePolyline(points, thickness, color, closed = false) {
            const { minX, minY, maxX, maxY } = boundsOfPoints(points);
            rasterize(
                {
                    minX: minX - thickness,
                    maxX: maxX + thickness,
                    minY: minY - thickness,
                    maxY: maxY + thickness,
                },
                (x, y) =>
                    polylineDistance(x, y, points, closed) <= thickness / 2,
                color,
            );
        },

        drawLine(x1, y1, x2, y2, thickness, color) {
            renderer.strokePolyline(
                [
                    [x1, y1],
                    [x2, y2],
                ],
                thickness,
                color,
            );
        },

        star(cx, cy, outer, inner, points, rotationDeg, color) {
            const polygon = [];
            const count = points * 2;
            for (let i = 0; i < count; i += 1) {
                const radius = i % 2 === 0 ? outer : inner;
                const angle =
                    ((rotationDeg + (i / count) * 360) * Math.PI) / 180;
                polygon.push([
                    cx + Math.cos(angle) * radius,
                    cy + Math.sin(angle) * radius,
                ]);
            }
            renderer.fillPolygon(polygon, color);
            return polygon;
        },

        downsample() {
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
                                ((y * SCALE + sy) * WORK_SIZE +
                                    x * SCALE +
                                    sx) *
                                4;
                            const alpha = buffer[offset + 3];
                            alphaSum += alpha;
                            redSum += buffer[offset] * alpha;
                            greenSum += buffer[offset + 1] * alpha;
                            blueSum += buffer[offset + 2] * alpha;
                        }
                    }
                    const outputOffset = (y * SIZE + x) * 4;
                    png.data[outputOffset + 3] = Math.round(
                        alphaSum / (SCALE * SCALE),
                    );
                    if (alphaSum > 0) {
                        png.data[outputOffset] = Math.round(redSum / alphaSum);
                        png.data[outputOffset + 1] = Math.round(
                            greenSum / alphaSum,
                        );
                        png.data[outputOffset + 2] = Math.round(
                            blueSum / alphaSum,
                        );
                    }
                }
            }
            return PNG.sync.write(png);
        },
    };

    return renderer;
}

function renderIcon(drawShapes) {
    const renderer = createRenderer();
    const colors = Object.fromEntries(
        Object.entries(COLORS).map(([key, hex]) => [key, parseColor(hex)]),
    );
    drawShapes(renderer, colors);
    return renderer.downsample();
}

// ── 贴纸底块：暖黄圆角块 + 墨黑粗描边 + 右下错位硬阴影 + 微旋转 ──
const STICKER_BOX = { x: 9, y: 10.5, width: 51, height: 51, radius: 15.5 };
const STICKER_CENTER = [34.5, 36];
const STICKER_ROTATE = -5;
const STICKER_STROKE = 5.5;
const STICKER_SHADOW = [4.5, 4.5];

function drawSticker(renderer, colors) {
    renderer.rotate(
        STICKER_ROTATE,
        STICKER_CENTER[0],
        STICKER_CENTER[1],
        STICKER_SHADOW[0],
        STICKER_SHADOW[1],
        () => {
            renderer.fillRoundedRect(STICKER_BOX, colors.ink);
        },
    );
    renderer.rotate(
        STICKER_ROTATE,
        STICKER_CENTER[0],
        STICKER_CENTER[1],
        0,
        0,
        () => {
            renderer.fillRoundedRect(STICKER_BOX, colors.yellow);
            renderer.strokeRoundedRect(
                STICKER_BOX,
                STICKER_STROKE,
                colors.ink,
            );
        },
    );
}

function withSticker(renderer, colors, drawIcon) {
    drawSticker(renderer, colors);
    renderer.rotate(
        STICKER_ROTATE,
        STICKER_CENTER[0],
        STICKER_CENTER[1],
        0,
        0,
        () => {
            drawIcon();
        },
    );
}

// ── 实验室：手绘烧瓶 + 珊瑚红气泡 + 奶油白小星星 ──
function drawLabActive(renderer, colors) {
    withSticker(renderer, colors, () => {
        // 液体（珊瑚红）先铺，再压墨黑描边
        renderer.fillPolygon(
            [
                [24.2, 40.4],
                [45.2, 40.4],
                [47.8, 46.8],
                [21.8, 46.8],
            ],
            colors.coral,
        );
        // 瓶口
        renderer.drawLine(28.2, 21.4, 41.2, 21.4, 4.6, colors.ink);
        // 瓶颈
        renderer.drawLine(28.8, 21.4, 28.8, 30, 4.4, colors.ink);
        renderer.drawLine(40.6, 21.4, 40.6, 30, 4.4, colors.ink);
        // 瓶身斜边 + 圆润瓶底
        renderer.drawLine(28.8, 30, 20.8, 48.4, 4.4, colors.ink);
        renderer.drawLine(40.6, 30, 48.6, 48.4, 4.4, colors.ink);
        renderer.drawLine(20.8, 48.4, 48.6, 48.4, 4.8, colors.ink);
        // 液面高光
        renderer.drawLine(28.6, 43.8, 36.4, 43.8, 1.8, colors.cream);
        // 气泡（珊瑚红 + 墨黑细描边）
        renderer.fillCircle(37.4, 34.4, 3.2, colors.coral);
        renderer.strokeCircle(37.4, 34.4, 3.2, 1.8, colors.ink);
        renderer.fillCircle(29.8, 37.4, 1.9, colors.coral);
        renderer.strokeCircle(29.8, 37.4, 1.9, 1.4, colors.ink);
        // 瓶口右侧飘出的气泡
        renderer.fillCircle(47.2, 25.6, 2.8, colors.coral);
        renderer.strokeCircle(47.2, 25.6, 2.8, 1.8, colors.ink);
        // 奶油白小星星（呼应「实验室」+ 新设计星星元素）
        renderer.star(20.6, 25.8, 5.2, 2.0, 4, -90, colors.ink);
        renderer.star(20.6, 25.8, 3.8, 1.4, 4, -90, colors.cream);
    });
}

function drawLabInactive(renderer, colors) {
    const gray = colors.inactive;
    const thickness = 5;
    // 瓶口
    renderer.drawLine(28.5, 15.5, 52, 15.5, thickness, gray);
    // 瓶颈
    renderer.drawLine(29.6, 15.5, 29.6, 30, thickness, gray);
    renderer.drawLine(50.9, 15.5, 50.9, 30, thickness, gray);
    // 瓶身斜边 + 瓶底
    renderer.drawLine(29.6, 30, 18.4, 57.5, thickness, gray);
    renderer.drawLine(50.9, 30, 62.1, 57.5, thickness, gray);
    renderer.drawLine(18.4, 57.5, 62.1, 57.5, thickness, gray);
    // 液面
    renderer.drawLine(23.4, 45.6, 57.1, 45.6, 4.4, gray);
    // 气泡
    renderer.strokeCircle(33.4, 51.8, 3, 3.2, gray);
    renderer.strokeCircle(45.6, 51.8, 2.4, 3.2, gray);
    // 瓶口上方的小气泡
    renderer.strokeCircle(43.4, 24.4, 3, 3.4, gray);
}

// ── 心情卡：橘猫头（左眼圆点 + 右眼 wink，奶油白口鼻、珊瑚红鼻头） ──
function drawCatActive(renderer, colors) {
    withSticker(renderer, colors, () => {
        // 耳朵（在头后面）
        const leftEar = [
            [23.6, 33.2],
            [21.4, 19.6],
            [35.4, 26.4],
        ];
        const rightEar = [
            [49.4, 33.2],
            [51.6, 19.6],
            [37.6, 26.4],
        ];
        for (const ear of [leftEar, rightEar]) {
            renderer.fillPolygon(ear, colors.cat);
            renderer.strokePolyline(ear, 5, colors.ink, true);
        }
        // 内耳（珊瑚红）
        renderer.fillPolygon(
            [
                [26.0, 29.4],
                [24.6, 22.6],
                [31.6, 26.8],
            ],
            colors.coral,
        );
        renderer.fillPolygon(
            [
                [47.0, 29.4],
                [48.4, 22.6],
                [41.4, 26.8],
            ],
            colors.coral,
        );
        // 猫头
        renderer.fillCircle(36.5, 38.6, 15.4, colors.cat);
        renderer.strokeCircle(36.5, 38.6, 15.4, 4.4, colors.ink);
        // 奶油白口鼻
        renderer.fillEllipse(36.5, 45.2, 8.6, 5.4, colors.cream);
        // 左眼：墨黑圆点；右眼：wink 眯眼弧线
        renderer.fillCircle(30.2, 37.6, 2.5, colors.ink);
        renderer.strokePolyline(
            [
                [41.2, 36.2],
                [43.8, 38.8],
                [46.4, 36.2],
            ],
            2.6,
            colors.ink,
        );
        // 珊瑚红鼻头
        renderer.fillPolygon(
            [
                [34.9, 42.3],
                [38.1, 42.3],
                [36.5, 44.4],
            ],
            colors.coral,
        );
        // 小嘴
        renderer.drawLine(36.5, 44.4, 36.5, 45.8, 1.8, colors.ink);
        renderer.strokePolyline(
            [
                [33.8, 46.6],
                [36.5, 45.8],
                [39.2, 46.6],
            ],
            1.8,
            colors.ink,
        );
    });
}

function drawCatInactive(renderer, colors) {
    const gray = colors.inactive;
    const stroke = 5;
    // 耳朵
    const leftEar = [
        [25.4, 31.8],
        [20.6, 13.4],
        [37.2, 23.6],
    ];
    const rightEar = [
        [55.6, 31.8],
        [60.4, 13.4],
        [43.8, 23.6],
    ];
    for (const ear of [leftEar, rightEar]) {
        renderer.strokePolyline(ear, stroke, gray, true);
    }
    // 猫头
    renderer.strokeCircle(40.5, 44.6, 19.4, stroke, gray);
    // 左眼圆点 + 右眼 wink
    renderer.fillCircle(33.8, 43.2, 2.9, gray);
    renderer.strokePolyline(
        [
            [44.6, 41.4],
            [47.4, 44.2],
            [44.6, 47],
        ],
        3.2,
        gray,
        false,
    );
    // 鼻头 + 小嘴
    renderer.fillPolygon(
        [
            [38.6, 48.2],
            [42.4, 48.2],
            [40.5, 50.6],
        ],
        gray,
    );
    renderer.strokePolyline(
        [
            [36.8, 53.2],
            [40.5, 52],
            [44.2, 53.2],
        ],
        2.8,
        gray,
    );
}

function saveIcon(name, renderIconFn, active) {
    const png = renderIcon((shapes, colors) => renderIconFn(shapes, colors));
    const suffix = active ? "-active" : "";
    const outputPath = resolve(OUTPUT_DIR, `${name}${suffix}.png`);
    writeFileSync(outputPath, png);
    console.log(
        `generated ${name}${suffix}.png (${png.length} bytes)`,
    );
}

mkdirSync(OUTPUT_DIR, { recursive: true });
saveIcon("lab", drawLabInactive, false);
saveIcon("lab", drawLabActive, true);
saveIcon("mood", drawCatInactive, false);
saveIcon("mood", drawCatActive, true);
