/**
 * process-gallery-bg — 展柜底图（图鉴墙 / 展台）压缩脚本
 *
 * 数据源：owner 生成的两张 Gemini 9:16 底图（只读，不修改源文件）
 *   - Gemini_Generated_Image_b87b36c8adda949c.jpeg → gallery-wall.jpg   图鉴墙
 *   - Gemini_Generated_Image_0f7acbd7f1b65b02.jpeg → gallery-stage.jpg  展台
 * 默认读取 F:/fun/1223，可用环境变量 GALLERY_BG_SOURCE_DIR 覆盖。
 * 产物：src/static/mood-cards/gallery-wall.jpg / gallery-stage.jpg
 *       （1125×2000，9:16，JPEG，单张 ≤ 60KB）
 *
 * 处理步骤：用本机 ffmpeg 等比缩放到 1125 宽 + JPEG q4 压缩。
 *
 * 用法：node scripts/process-gallery-bg.mjs
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE_DIR =
    process.env.GALLERY_BG_SOURCE_DIR || "F:/fun/1223";
const OUT_DIR = resolve(__dirname, "../src/static/mood-cards");

const MAX_BYTES = 60 * 1024;

const ASSETS = [
    {
        src: "Gemini_Generated_Image_b87b36c8adda949c.jpeg",
        out: "gallery-wall.jpg",
    },
    {
        src: "Gemini_Generated_Image_0f7acbd7f1b65b02.jpeg",
        out: "gallery-stage.jpg",
    },
];

mkdirSync(OUT_DIR, { recursive: true });

for (const asset of ASSETS) {
    const srcPath = resolve(SOURCE_DIR, asset.src);
    if (!existsSync(srcPath)) {
        throw new Error(
            `缺少展柜底图源文件：${srcPath}（可用 GALLERY_BG_SOURCE_DIR 指定目录）`,
        );
    }
    const outPath = resolve(OUT_DIR, asset.out);
    const result = spawnSync(
        "ffmpeg",
        [
            "-y",
            "-loglevel",
            "error",
            "-i",
            srcPath,
            "-vf",
            "scale=1125:-2",
            "-q:v",
            "4",
            outPath,
        ],
        { encoding: "utf8" },
    );
    if (result.error || result.status !== 0) {
        throw new Error(
            `ffmpeg 处理失败 ${asset.src}：${result.error?.message || result.stderr}`,
        );
    }
    const size = statSync(outPath).size;
    console.log(
        `${asset.out.padEnd(18)} ${(size / 1024).toFixed(1)}KB`,
    );
    if (size > MAX_BYTES) {
        throw new Error(
            `${asset.out} 体积 ${size} bytes 超过上限 ${MAX_BYTES} bytes`,
        );
    }
}
console.log(`done -> ${OUT_DIR}`);
