/**
 * process-home3d-assets.mjs — 首页 3D 重做素材处理（可复现）
 *
 * 源目录：F:/我的南京/素材/1228/neihao-3d（7 张 Gemini 透明底单件，原始 3.8–7.4MB，不入库）
 * 处理链路：透明区 RGB 清零 → 半透明边缘 unspill 去暖灰 → 裁 alpha 包围盒 →
 *           预乘 alpha 面积平均下采样 → RGBA 中位切分 256 色索引量化（保留 8-bit 软 alpha 边）→
 *           索引 PNG（colorType 3 + PLTE + tRNS，体积 ~ 原色 1/2.5）
 * 产物：src/static/home-3d/*.png（@2x~@3x 显示尺寸，体积受控）
 *
 * 用法：node scripts/process-home3d-assets.mjs [--src <dir>] [--out <dir>] [--colors 256]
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
const SRC_DIR = arg("src", "F:/我的南京/素材/1228/neihao-3d");
const OUT_DIR = arg("out", path.join(root, "src/static/home-3d"));
const COLORS = Math.max(2, Math.min(256, Number(arg("colors", "256"))));

const BG = [142, 137, 131]; // 源图 alpha=0 区域的暖灰 RGB 残留

/** 7 张单件：输出名 / 源文件 / 目标宽度（px，约 2x~3x 展示尺寸） */
const ASSETS = [
    { out: 'tray.png', src: 'Gemini_Generated_Image_be5040b7160d7f02 (1).png', width: 780, indexed: true, dither: true },
    // 仓鼠有嘴下/白肚皮大面积平滑渐变：开抖动（同 tray）抑制 256 色最近邻量化的色带/波纹
    { out: 'hamster.png', src: 'Gemini_Generated_Image_be5040b7160d7f02.png', width: 580, indexed: true, dither: true },
    { out: 'start-button.png', src: 'Gemini_Generated_Image_be5040b7160d7f02 (2).png', width: 600, indexed: true },
    { out: 'cloud.png', src: 'Gemini_Generated_Image_be5040b7160d7f02 (3).png', width: 300, indexed: true },
    { out: 'console.png', src: 'Gemini_Generated_Image_be5040b7160d7f02 (4).png', width: 320, indexed: true },
    { out: 'bottle.png', src: 'Gemini_Generated_Image_be5040b7160d7f02 (5).png', width: 300, indexed: true },
    { out: 'robot.png', src: 'Gemini_Generated_Image_be5040b7160d7f02 (6).png', width: 200, indexed: true },
];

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

/** Floyd–Steinberg 误差扩散量化（仅用于大面积平滑渐变素材如底框，抑制色带） */
function quantizeDithered(png, palette) {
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
    const STRENGTH = 0.72;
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

/**
 * 把每个像素映射到最近调色板颜色（索引 0 为全透明）。
 * 距离在预乘 alpha 空间比较（更贴近合成后的观感）；5-bit 桶缓存加速。
 */
function quantize(png, palette) {
    const { width: w, height: h, data } = png;
    const indices = new Uint8Array(w * h);
    const cache = new Map();
    const nearest = (r, g, b, a) => {
        if (a === 0) return 0;
        const key = ((r >> 3) << 15) | ((g >> 3) << 10) | ((b >> 3) << 5) | (a >> 3);
        const hit = cache.get(key);
        if (hit !== undefined) return hit;
        const pr = r * (a / 255);
        const pg = g * (a / 255);
        const pb = b * (a / 255);
        let bi = 1;
        let bd = Infinity;
        for (let i = 1; i < palette.length; i += 1) {
            const p = palette[i];
            const pa = p[3] / 255;
            const rm = pr - p[0] * pa;
            const gm = pg - p[1] * pa;
            const bm = pb - p[2] * pa;
            const am = a - p[3];
            const d = 2 * rm * rm + 4 * gm * gm + 3 * bm * bm + 1.2 * am * am;
            if (d < bd) {
                bd = d;
                bi = i;
            }
        }
        cache.set(key, bi);
        return bi;
    };
    for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
        indices[p] = nearest(data[i], data[i + 1], data[i + 2], data[i + 3]);
    }
    return indices;
}

// ===== 索引 PNG（colorType 3 + PLTE + tRNS）写出 =====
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

fs.mkdirSync(OUT_DIR, { recursive: true });
let total = 0;
for (const asset of ASSETS) {
    const srcPath = path.join(SRC_DIR, asset.src);
    const png = decontaminate(PNG.sync.read(fs.readFileSync(srcPath)));
    const box = alphaBBox(png);
    const cropped = crop(png, box);
    const resized = downscale(cropped, asset.width);
    const outPath = path.join(OUT_DIR, asset.out);
    let bytes;
    if (asset.indexed === false) {
        // 大面积平滑渐变（底框）用 24 位 RGBA 避免色带；pngjs 直接写 colorType 6
        const buf = PNG.sync.write(resized, {
            colorType: 6,
            inputColorType: 6,
            inputHasAlpha: true,
            deflateLevel: 9,
            deflateStrategy: 0,
            filterType: -1,
        });
        fs.writeFileSync(outPath, buf);
        bytes = buf.length;
    } else {
        const palette = buildPalette(resized, COLORS);
        const indices = asset.dither ? quantizeDithered(resized, palette) : quantize(resized, palette);
        bytes = writeIndexedPng(resized.width, resized.height, indices, palette, outPath);
    }
    total += bytes;
    console.log(
        `${asset.out.padEnd(18)} ${String(resized.width).padStart(4)}x${String(resized.height).padEnd(4)} ` +
        `${(bytes / 1024).toFixed(1)} KB  (crop ${box.w}x${box.h})`,
    );
}
// 词标 PNG 由 scripts/generate-home3d-wordmark.ps1 生成（32bpp），这里顺带做索引量化压缩（幂等：已是 colorType 3 则跳过）
const wmPath = path.join(OUT_DIR, 'wordmark.png');
if (fs.existsSync(wmPath)) {
    const rawBytes = fs.readFileSync(wmPath);
    if (rawBytes[25] !== 3) {
        const wm = PNG.sync.read(rawBytes);
        const palette = buildPalette(wm, 160);
        const indices = quantize(wm, palette);
        const bytes = writeIndexedPng(wm.width, wm.height, indices, palette, wmPath);
        total += bytes;
        console.log(`wordmark.png       ${String(wm.width).padStart(4)}x${String(wm.height).padEnd(4)}  ${(bytes / 1024).toFixed(1)} KB`);
    } else {
        total += rawBytes.length;
        console.log(`wordmark.png       (already indexed) ${(rawBytes.length / 1024).toFixed(1)} KB`);
    }
}
console.log(`TOTAL ${(total / 1024).toFixed(1)} KB -> ${OUT_DIR}`);
