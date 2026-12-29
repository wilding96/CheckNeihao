/**
 * optimize-static-pngs.mjs — 把「真彩 RGBA（colorType 6）但实际颜色数 ≤256」的小 PNG 无损转成 8-bit 索引 PNG
 *
 * 背景（item 84）：上传报 80051（编译后源码包超 2MB），除开上传压缩、删死图、重压 JPG 外，
 * 6 张 ct6 真彩小图标（icon_locker / icon_popup / icon_weather_bottle / release/mech-balloon /
 * mech-bug / mech-paper，共 16,864 B）实际只用 23~83 种颜色，RGBA 每像素 4 字节浪费。
 * 这里按出现顺序建调色板（≤256 色，无需量化、像素逐字节无损）写出 colorType 3 + PLTE + tRNS，
 * 合计 16,864 → 6,595 B（省 10,269 B），解码后与原图 RGBA 完全一致（脚本末尾逐像素回读校验）。
 *
 * 用法：node scripts/optimize-static-pngs.mjs [--check]
 *   --check 只校验当前文件是否已是无损索引版（不写盘）
 * 说明：JPG 重压（ffmpeg -q:v 7 -huffman optimal）为人工步骤，源图见 item 84 规格；
 *       本脚本只处理上面 6 张 PNG。清单外的 PNG 不碰（home-3d 的 hamster/tray 等抖动图保持原样）。
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK_ONLY = process.argv.includes("--check");

const TARGETS = [
    "src/static/home-art/icon_locker.png",
    "src/static/home-art/icon_popup.png",
    "src/static/home-art/icon_weather_bottle.png",
    "src/static/release/mech-balloon.png",
    "src/static/release/mech-bug.png",
    "src/static/release/mech-paper.png",
];

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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

function encodeIndexed(width, height, indices, palette) {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 3; // indexed color
    const plte = Buffer.alloc(palette.length * 3);
    const trns = Buffer.alloc(palette.length);
    for (let i = 0; i < palette.length; i += 1) {
        plte[i * 3] = palette[i][0];
        plte[i * 3 + 1] = palette[i][1];
        plte[i * 3 + 2] = palette[i][2];
        trns[i] = palette[i][3];
    }
    const raw = Buffer.alloc((width + 1) * height);
    for (let y = 0; y < height; y += 1) {
        raw[y * (width + 1)] = 0; // filter: None
        for (let x = 0; x < width; x += 1) raw[y * (width + 1) + 1 + x] = indices[y * width + x];
    }
    const idat = zlib.deflateSync(raw, { level: 9, strategy: 0 });
    return Buffer.concat([
        sig,
        chunk("IHDR", ihdr),
        chunk("PLTE", plte),
        chunk("tRNS", trns),
        chunk("IDAT", idat),
        chunk("IEND", Buffer.alloc(0)),
    ]);
}

function pngColorType(buf) {
    return buf[25]; // IHDR colorType（PNG 签名 8 + 长度 4 + 类型 4 + 宽 4 + 高 4 + 位深 1 → 偏移 25）
}

let failed = 0;
let totalBefore = 0;
let totalAfter = 0;
for (const rel of TARGETS) {
    const file = path.join(root, rel);
    const before = fs.readFileSync(file);
    if (CHECK_ONLY) {
        const ok = pngColorType(before) === 3;
        if (!ok) failed += 1;
        totalAfter += before.length;
        console.log(`${ok ? "✔" : "✘"} ${rel} ${before.length} B colorType=${pngColorType(before)}`);
        continue;
    }
    if (pngColorType(before) === 3) {
        // 已是索引 PNG（脚本跑过），幂等跳过
        totalBefore += before.length;
        totalAfter += before.length;
        console.log(`= ${rel} 已是索引版 ${before.length} B`);
        continue;
    }
    const png = PNG.sync.read(before);
    const { width: w, height: h, data } = png;
    const map = new Map();
    const palette = [];
    const indices = Buffer.alloc(w * h);
    for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
        const key = ((data[i] << 24) | (data[i + 1] << 16) | (data[i + 2] << 8) | data[i + 3]) >>> 0;
        let idx = map.get(key);
        if (idx === undefined) {
            idx = palette.length;
            palette.push([data[i], data[i + 1], data[i + 2], data[i + 3]]);
            map.set(key, idx);
        }
        indices[p] = idx;
    }
    if (palette.length > 256) {
        console.error(`✘ ${rel} 颜色数 ${palette.length} > 256，跳过（不量化，保留原图）`);
        failed += 1;
        continue;
    }
    const out = encodeIndexed(w, h, indices, palette);
    // 逐像素回读校验：解码结果必须与原 RGBA 完全一致（无损）
    const back = PNG.sync.read(out);
    let lossless = back.width === w && back.height === h && back.data.length === data.length;
    if (lossless) {
        for (let i = 0; i < data.length; i += 1) {
            if (back.data[i] !== data[i]) {
                lossless = false;
                break;
            }
        }
    }
    if (!lossless) {
        console.error(`✘ ${rel} 索引版解码后与原图不一致，放弃写入`);
        failed += 1;
        continue;
    }
    totalBefore += before.length;
    totalAfter += out.length;
    fs.writeFileSync(file, out);
    console.log(`${rel.padEnd(46)} ${String(palette.length).padStart(3)} 色 ${before.length} → ${out.length} B（无损，省 ${before.length - out.length}）`);
}
if (!CHECK_ONLY) console.log(`TOTAL ${totalBefore} → ${totalAfter} B（省 ${totalBefore - totalAfter}）`);
if (failed > 0) {
    console.error(`[optimize-static-pngs] ${failed} 张未通过`);
    process.exit(1);
}
