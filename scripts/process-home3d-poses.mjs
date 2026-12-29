/**
 * process-home3d-poses.mjs — 首页 3D 仓鼠「状态表情系统」表情素材处理（可复现）
 *
 * 源目录：F:/我的南京/素材/1229（15 张 1024×1024 透明底 Gemini 单件，只读，不入库）
 * 用途：首页仓鼠随「情绪天气 5 / 戳一戳 7 句 / 连击 ×5·×7·×9·×12 / 今日已答态」换神态。
 *       产物不进小程序包（主包只剩 ~50KB），托管在云存储 home-3d/poses/<key>.png，
 *       首页按需 wx.cloud.downloadFile 到 USER_DATA_PATH 持久缓存，离线/失败回退本地 hamster.png。
 * 处理链路（同 1228 管线）：透明区 RGB 清零 → 半透明边缘 unspill 去暖灰 → 裁 alpha 包围盒 →
 *           等比 contain 适配 580×572 画布 → 预乘 alpha 面积平均下采样 → 水平居中、底边对齐画布底部
 *           （角色底部 ≥10% 落在托盘开口裁剪线 左 88.1% / 右 77.8% 以下，被托盘沿遮住不穿帮）→
 *           RGBA 4D 中位切分 256 色 + Floyd–Steinberg 误差扩散抖动（同 tray/hamster，避免色带）→
 *           索引 PNG（colorType 3 + PLTE + tRNS，保留 8-bit 软 alpha 边）
 * 产物：cloud-assets/home3d-poses/<key>.png（15 张，580×572，与 src/static/home-3d/hamster.png 同画布几何，
 *       换图零布局变化、.hero-mascot-clip 的 clip-path 不用改）。
 * 用法：node scripts/process-home3d-poses.mjs [--src <dir>] [--out <dir>] [--colors 256]
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
function arg(name, fallback) {
    const i = args.indexOf(`--${name}`);
    return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}
const SRC_DIR = arg("src", "F:/我的南京/素材/1229");
const OUT_DIR = arg("out", path.join(root, "cloud-assets/home3d-poses"));
const COLORS = Math.max(2, Math.min(256, Number(arg("colors", "256"))));

const BG = [142, 137, 131]; // 源图 alpha=0 区域的暖灰 RGB 残留（与 1228 同批出图）
const CANVAS_W = 580; // 与 src/static/home-3d/hamster.png 同尺寸（.hero-mascot-clip 同一几何）
const CANVAS_H = 572;

/**
 * 15 张表情：key ↔ 源文件（文件名无后缀 = #0，`(n)` = #n）
 * kind: "half" 半身（胸口以上平切底）/ "full" 全身坐姿或站姿
 * scale / dx / dy：相对「contain 适配 + 水平居中 + 底边对齐」默认摆位的微调（默认 1 / 0 / 0，可复现）
 */
const POSES = [
    { key: "hop", src: "Gemini_Generated_Image.png", kind: "full" },
    { key: "back", src: "Gemini_Generated_Image (1).png", kind: "full" },
    { key: "magnifier", src: "Gemini_Generated_Image (2).png", kind: "full" },
    { key: "sit-wave", src: "Gemini_Generated_Image (3).png", kind: "full" },
    { key: "grumpy", src: "Gemini_Generated_Image (4).png", kind: "half" },
    { key: "shock", src: "Gemini_Generated_Image (5).png", kind: "half" },
    { key: "doze", src: "Gemini_Generated_Image (6).png", kind: "half" },
    { key: "wink", src: "Gemini_Generated_Image (7).png", kind: "half" },
    { key: "seeds", src: "Gemini_Generated_Image (8).png", kind: "half" },
    { key: "hopeful", src: "Gemini_Generated_Image (9).png", kind: "half" },
    { key: "dizzy", src: "Gemini_Generated_Image (10).png", kind: "half" },
    { key: "gasp", src: "Gemini_Generated_Image (11).png", kind: "half" },
    { key: "content", src: "Gemini_Generated_Image (12).png", kind: "half" },
    { key: "cheer", src: "Gemini_Generated_Image (13).png", kind: "half" },
    { key: "hooray", src: "Gemini_Generated_Image (14).png", kind: "half" },
].map((p) => ({ scale: 1, dx: 0, dy: 0, dither: true, ...p }));

function decontaminate(png) {
    const { data } = png;
    for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a === 0) {
            data[i] = 0;
            data[i + 1] = 0;
            data[i + 2] = 0;
        } else if (a < 255) {
            const f = 255 / a;
            const k = (255 - a) / 255;
            data[i] = Math.max(0, Math.min(255, Math.round((data[i] - BG[0] * k) * f)));
            data[i + 1] = Math.max(0, Math.min(255, Math.round((data[i + 1] - BG[1] * k) * f)));
            data[i + 2] = Math.max(0, Math.min(255, Math.round((data[i + 2] - BG[2] * k) * f)));
        }
    }
    return png;
}

function alphaBBox(png, threshold = 8, pad = 2) {
    const { width: w, height: h, data } = png;
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
            if (data[(y * w + x) * 4 + 3] > threshold) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
            }
        }
    }
    x0 = Math.max(0, x0 - pad);
    y0 = Math.max(0, y0 - pad);
    x1 = Math.min(w - 1, x1 + pad);
    y1 = Math.min(h - 1, y1 + pad);
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function crop(png, box) {
    const out = new PNG({ width: box.w, height: box.h });
    for (let y = 0; y < box.h; y += 1) {
        const srcStart = ((y + box.y) * png.width + box.x) * 4;
        png.data.copy(out.data, y * box.w * 4, srcStart, srcStart + box.w * 4);
    }
    return out;
}

/** 预乘 alpha 面积平均下采样（保留软 alpha 边） */
function downscale(png, targetW) {
    const { width: w, height: h, data } = png;
    if (w <= targetW) return png;
    const tw = targetW;
    const th = Math.max(1, Math.round((h * targetW) / w));
    const out = new PNG({ width: tw, height: th });
    const sx = w / tw;
    const sy = h / th;
    for (let oy = 0; oy < th; oy += 1) {
        const y0 = Math.floor(oy * sy);
        const y1 = Math.max(y0 + 1, Math.min(h, Math.ceil((oy + 1) * sy)));
        for (let ox = 0; ox < tw; ox += 1) {
            const x0 = Math.floor(ox * sx);
            const x1 = Math.max(x0 + 1, Math.min(w, Math.ceil((ox + 1) * sx)));
            let sr = 0;
            let sg = 0;
            let sb = 0;
            let sa = 0;
            let n = 0;
            for (let y = y0; y < y1; y += 1) {
                for (let x = x0; x < x1; x += 1) {
                    const i = (y * w + x) * 4;
                    const a = data[i + 3] / 255;
                    sr += data[i] * a;
                    sg += data[i + 1] * a;
                    sb += data[i + 2] * a;
                    sa += a;
                    n += 1;
                }
            }
            const oi = (oy * tw + ox) * 4;
            if (sa > 0) {
                out.data[oi] = Math.round(sr / sa);
                out.data[oi + 1] = Math.round(sg / sa);
                out.data[oi + 2] = Math.round(sb / sa);
            }
            out.data[oi + 3] = Math.round((sa / n) * 255);
        }
    }
    return out;
}

/**
 * RGBA 4D 中位切分（5-bit 直方图聚合，忽略全透明像素）
 * 返回 [ [r,g,b,a], ... ]，第 0 项固定为全透明 (0,0,0,0)
 */
function buildPalette(png, maxColors) {
    const { data } = png;
    const binsMap = new Map();
    for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a === 0) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const key = ((r >> 3) << 15) | ((g >> 3) << 10) | ((b >> 3) << 5) | (a >> 3);
        let bin = binsMap.get(key);
        if (!bin) {
            bin = { n: 0, r: 0, g: 0, b: 0, a: 0 };
            binsMap.set(key, bin);
        }
        bin.n += 1;
        bin.r += r;
        bin.g += g;
        bin.b += b;
        bin.a += a;
    }
    const bins = [];
    for (const bin of binsMap.values()) {
        bins.push({
            n: bin.n,
            r: bin.r / bin.n,
            g: bin.g / bin.n,
            b: bin.b / bin.n,
            a: bin.a / bin.n,
        });
    }
    const makeBox = (list) => {
        let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0, aMin = 255, aMax = 0;
        let weight = 0;
        for (const p of list) {
            if (p.r < rMin) rMin = p.r;
            if (p.r > rMax) rMax = p.r;
            if (p.g < gMin) gMin = p.g;
            if (p.g > gMax) gMax = p.g;
            if (p.b < bMin) bMin = p.b;
            if (p.b > bMax) bMax = p.b;
            if (p.a < aMin) aMin = p.a;
            if (p.a > aMax) aMax = p.a;
            weight += p.n;
        }
        const ranges = [rMax - rMin, gMax - gMin, bMax - bMin, (aMax - aMin) * 1.4];
        const axis = ranges.indexOf(Math.max(...ranges));
        return {
            list,
            ranges,
            axis,
            weight,
            score: Math.max(...ranges) * Math.sqrt(weight),
        };
    };
    const boxes = [makeBox(bins)];
    const target = maxColors - 1; // 预留 1 个全透明色
    while (boxes.length < target) {
        let bi = -1;
        let best = 0;
        for (let i = 0; i < boxes.length; i += 1) {
            const b = boxes[i];
            if (b.list.length > 1 && b.score > best) {
                best = b.score;
                bi = i;
            }
        }
        if (bi < 0) break;
        const box = boxes[bi];
        const ch = ["r", "g", "b", "a"][box.axis];
        const sorted = box.list.slice().sort((p, q) => p[ch] - q[ch]);
        let half = box.weight / 2;
        let acc = 0;
        let cut = 1;
        for (let i = 0; i < sorted.length - 1; i += 1) {
            acc += sorted[i].n;
            cut = i + 1;
            if (acc >= half) break;
        }
        boxes.splice(bi, 1, makeBox(sorted.slice(0, cut)), makeBox(sorted.slice(cut)));
    }
    const palette = [[0, 0, 0, 0]];
    for (const box of boxes) {
        let r = 0, g = 0, b = 0, a = 0, w = 0;
        for (const p of box.list) {
            r += p.r * p.n;
            g += p.g * p.n;
            b += p.b * p.n;
            a += p.a * p.n;
            w += p.n;
        }
        palette.push([
            Math.round(r / w),
            Math.round(g / w),
            Math.round(b / w),
            Math.max(1, Math.round(a / w)),
        ]);
    }
    return palette;
}

/** Floyd–Steinberg 误差扩散量化（抑制 256 色最近邻量化的色带/波纹，同 tray/hamster） */
function quantizeDithered(png, palette, strength = 0.72) {
    const { width: w, height: h, data } = png;
    const indices = new Uint8Array(w * h);
    const n = palette.length;
    const pr = new Float32Array(n), pg = new Float32Array(n), pb = new Float32Array(n), pa = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
        pr[i] = palette[i][0] * (palette[i][3] / 255);
        pg[i] = palette[i][1] * (palette[i][3] / 255);
        pb[i] = palette[i][2] * (palette[i][3] / 255);
        pa[i] = palette[i][3];
    }
    const buf = new Float32Array(w * h * 4);
    for (let i = 0; i < data.length; i += 1) buf[i] = data[i];
    const findNear = (r, g, b, a) => {
        if (a <= 0.5) return 0;
        const af = a / 255;
        const mr = r * af, mg = g * af, mb = b * af;
        let bi = 1, bd = Infinity;
        for (let i = 1; i < n; i += 1) {
            const rm = mr - pr[i], gm = mg - pg[i], bm = mb - pb[i], am = a - pa[i];
            const d = 2 * rm * rm + 4 * gm * gm + 3 * bm * bm + 1.2 * am * am;
            if (d < bd) { bd = d; bi = i; }
        }
        return bi;
    };
    const spread = (x, y, er, eg, eb, ea, f) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const o = (y * w + x) * 4;
        buf[o] = Math.max(0, Math.min(255, buf[o] + er * f));
        buf[o + 1] = Math.max(0, Math.min(255, buf[o + 1] + eg * f));
        buf[o + 2] = Math.max(0, Math.min(255, buf[o + 2] + eb * f));
        buf[o + 3] = Math.max(0, Math.min(255, buf[o + 3] + ea * f));
    };
    const STRENGTH = strength;
    for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
            const o = (y * w + x) * 4;
            const r = buf[o], g = buf[o + 1], b = buf[o + 2], a = buf[o + 3];
            const idx = findNear(r, g, b, a);
            indices[y * w + x] = idx;
            if (a <= 0.5) continue;
            const p = palette[idx];
            const er = (r - p[0]) * STRENGTH, eg = (g - p[1]) * STRENGTH, eb = (b - p[2]) * STRENGTH, ea = (a - p[3]) * STRENGTH;
            spread(x + 1, y, er, eg, eb, ea, 7 / 16);
            spread(x - 1, y + 1, er, eg, eb, ea, 3 / 16);
            spread(x, y + 1, er, eg, eb, ea, 5 / 16);
            spread(x + 1, y + 1, er, eg, eb, ea, 1 / 16);
        }
    }
    return indices;
}

// ===== 索引 PNG（colorType 3 + PLTE + tRNS）写出（同 1228 管线） =====
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[n] = c >>> 0;
    }
    return table;
})();
function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i += 1) {
        c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, "ascii");
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function writeIndexedPng(width, height, indices, palette, file) {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 3; // indexed color
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;
    const plte = Buffer.alloc(palette.length * 3);
    const trns = Buffer.alloc(palette.length);
    for (let i = 0; i < palette.length; i += 1) {
        plte[i * 3] = palette[i][0];
        plte[i * 3 + 1] = palette[i][1];
        plte[i * 3 + 2] = palette[i][2];
        trns[i] = palette[i][3];
    }
    // 扫描线：每行 1 字节 filter(0=None) + width 字节索引
    const raw = Buffer.alloc((width + 1) * height);
    for (let y = 0; y < height; y += 1) {
        raw[y * (width + 1)] = 0;
        for (let x = 0; x < width; x += 1) {
            raw[y * (width + 1) + 1 + x] = indices[y * width + x];
        }
    }
    const idat = zlib.deflateSync(raw, { level: 9, strategy: 0 });
    const png = Buffer.concat([
        sig,
        chunk("IHDR", ihdr),
        chunk("PLTE", plte),
        chunk("tRNS", trns),
        chunk("IDAT", idat),
        chunk("IEND", Buffer.alloc(0)),
    ]);
    fs.writeFileSync(file, png);
    return png.length;
}

/** 把 resized 摆到 580×572 透明画布：水平居中（+dx）、底边对齐画布底部（+dy） */
function placeOnCanvas(resized, dx, dy) {
    const canvas = new PNG({ width: CANVAS_W, height: CANVAS_H });
    // pngjs 新建 PNG 的 data 已是全 0（透明黑）
    const ox = Math.round((CANVAS_W - resized.width) / 2) + dx;
    const oy = CANVAS_H - resized.height + dy;
    const rw = resized.width;
    const rh = resized.height;
    for (let y = 0; y < rh; y += 1) {
        const ty = oy + y;
        if (ty < 0 || ty >= CANVAS_H) continue;
        const x0 = Math.max(0, -ox);
        const x1 = Math.min(rw, CANVAS_W - ox);
        if (x1 <= x0) continue;
        resized.data.copy(canvas.data, (ty * CANVAS_W + ox + x0) * 4, (y * rw + x0) * 4, (y * rw + x1) * 4);
    }
    return { canvas, ox, oy };
}

fs.mkdirSync(OUT_DIR, { recursive: true });
let total = 0;
for (const pose of POSES) {
    const srcPath = path.join(SRC_DIR, pose.src);
    const png = decontaminate(PNG.sync.read(fs.readFileSync(srcPath)));
    const box = alphaBBox(png);
    const cropped = crop(png, box);
    // contain 适配：等比缩到 580×572 以内（半身 ≈ 撑满画布；全身按高度适配、水平居中）
    const contain = Math.min(CANVAS_W / box.w, CANVAS_H / box.h);
    const scale = Math.min(contain * pose.scale, CANVAS_W / box.w, CANVAS_H / box.h);
    const targetW = Math.max(1, Math.min(CANVAS_W, Math.round(box.w * scale)));
    const resized = downscale(cropped, targetW);
    const { canvas, ox, oy } = placeOnCanvas(resized, pose.dx, pose.dy);
    const palette = buildPalette(canvas, COLORS);
    // 全部 15 张默认开抖动（dither: true，与 tray/hamster 同机制）；关掉即退化为纯最近邻量化
    const indices = pose.dither ? quantizeDithered(canvas, palette) : quantizeDithered(canvas, palette, 0);
    const outPath = path.join(OUT_DIR, `${pose.key}.png`);
    const bytes = writeIndexedPng(CANVAS_W, CANVAS_H, indices, palette, outPath);
    total += bytes;
    console.log(
        `${pose.key.padEnd(10)} ${pose.kind.padEnd(4)} crop ${String(box.w).padStart(4)}x${String(box.h).padEnd(4)} ` +
            `-> ${String(resized.width).padStart(3)}x${String(resized.height).padEnd(3)} @(${String(ox).padStart(3)},${String(oy).padStart(3)}) ` +
            `${(bytes / 1024).toFixed(1)} KB`,
    );
}
console.log(`TOTAL ${(total / 1024).toFixed(1)} KB (${POSES.length} poses) -> ${OUT_DIR}`);
