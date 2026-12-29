/**
 * estimate-upload-size.mjs — 上传体积自检（item 84）
 *
 * 背景：微信开发者工具上传校验的是「上传时编译后的源码包」wxpkg_size（≤ 2MB = 2,097,152 B），
 * 不是 dist 磁盘大小。2026-12-29 上传报错 80051 时实测 wxpkg_size = 2,507,274 B（2448KB），
 * dist 磁盘只有 2,048,007 B —— 差额来自 DevTools 编译：
 *   - es6:true + minified:false 时，SWC 把 uni-app 已压缩的 ES6+ JS 转成 ES5 且不再压缩：
 *     60 个非 cloudfunctions JS 磁盘 349,646 B → 685,925 B（DevTools 同版 @swc/core 1.15.33 实测）；
 *   - 开 minified:true（compress + mangle.toplevel）后同一批 JS → 383,361 B（+ ~5KB external helpers）；
 *   - 非 JS（wxml/wxss/json 等）的编译膨胀约 435KB；minifyWXSS:true 可再把 WXSS 215,010 → 210,527 B。
 *
 * 本脚本按同一口径估算当前 dist 上传后的 wxpkg_size，并校验上传设置是否真的落在 dist project.config.json：
 *   estimate = 非 cloudfunctions JS 磁盘字节 × SWC_MIN_RATIO + helpers 估算
 *            + dist 图片字节（png + jpg）
 *            + 非 JS 编译开销基线（含 minifyWXSS 节省）
 * 口径常量全部来自 2026-12-29 的实测基线（见上），属于保守估算
 * （ignoreUploadUnusedFiles:true 上传时还会过滤未引用静态文件，实际只会更小）。
 *
 * 用法：node scripts/estimate-upload-size.mjs [--dist <dir>]
 * 退出码：0 = 设置齐全且估算/原始体积均在阈值内；1 = 不达标或设置丢失。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** 上传上限：2MB */
export const UPLOAD_LIMIT = 2 * 1024 * 1024; // 2,097,152 B
/** 本次目标：估算编译后 ≤ 2,000,000 B（留足余量） */
export const ESTIMATE_TARGET = 2_000_000;
/** dist 原始体积兜底红线：1.85 MiB */
export const DIST_RAW_MAX = Math.floor(1.85 * 1024 * 1024); // 1,939,865 B

// —— 实测口径常量（2026-12-29，DevTools 同版 @swc/core 1.15.33，target es5，compress + mangle.toplevel）——
/** 基线：非 cloudfunctions JS 磁盘 349,646 B → minified 编译后 383,361 B */
export const SWC_MIN_RATIO = 383361 / 349646;
/** SWC external helpers（@swc/helpers/_/*）约 5KB（基线估算 388,000 − 383,361） */
export const SWC_HELPERS_BYTES = 4639;
/** 基线非 JS 编译开销：2,507,274 − 685,925（JS） − 4,639（helpers） − 1,381,715（图片） = 434,995 B */
export const NON_JS_OVERHEAD_BASE = 434995;
/** minifyWXSS:true 实测节省：215,010 → 210,527 */
export const WXSS_MINIFY_SAVING = 4483;

function walk(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walk(full));
        else out.push(full);
    }
    return out;
}

export function computeUploadEstimate(distDir) {
    const issues = [];
    const cfgPath = path.join(distDir, "project.config.json");
    if (!fs.existsSync(cfgPath)) {
        return { ok: false, issues: ["缺少 dist project.config.json（先运行 npm run build:mp-weixin）"] };
    }
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    const setting = cfg.setting || {};
    if (setting.minified !== true) issues.push("project.config.json setting.minified 不是 true");
    if (setting.ignoreUploadUnusedFiles !== true) issues.push("project.config.json setting.ignoreUploadUnusedFiles 不是 true");
    const minifyWxss = setting.minifyWXSS === true;

    const privPath = path.join(distDir, "project.private.config.json");
    if (fs.existsSync(privPath)) {
        try {
            const priv = JSON.parse(fs.readFileSync(privPath, "utf8"));
            const ps = priv && typeof priv.setting === "object" && priv.setting ? priv.setting : {};
            for (const key of ["minified", "ignoreUploadUnusedFiles", "minifyWXSS"]) {
                if (Object.prototype.hasOwnProperty.call(ps, key) && ps[key] !== setting[key]) {
                    issues.push(`project.private.config.json 覆盖了 setting.${key}=${JSON.stringify(ps[key])}`);
                }
            }
        } catch {
            issues.push("project.private.config.json 不是合法 JSON");
        }
    }

    const files = walk(distDir);
    let raw = 0;
    let jsRaw = 0;
    let imageBytes = 0;
    const byExt = {};
    for (const file of files) {
        const rel = path.relative(distDir, file).split(path.sep).join("/");
        const size = fs.statSync(file).size;
        raw += size;
        const ext = path.extname(file).toLowerCase();
        byExt[ext] = (byExt[ext] || 0) + size;
        if (ext === ".js" && !rel.startsWith("cloudfunctions/")) jsRaw += size;
        if (ext === ".jpg" || ext === ".jpeg" || ext === ".png") imageBytes += size;
    }
    const jsCompiledEstimate = Math.round(jsRaw * SWC_MIN_RATIO) + SWC_HELPERS_BYTES;
    const nonJsOverhead = NON_JS_OVERHEAD_BASE - (minifyWxss ? WXSS_MINIFY_SAVING : 0);
    const estimate = jsCompiledEstimate + imageBytes + nonJsOverhead;

    if (raw > DIST_RAW_MAX) issues.push(`dist 原始体积 ${raw} B 超过兜底红线 ${DIST_RAW_MAX} B（1.85 MiB）`);
    if (estimate > ESTIMATE_TARGET) issues.push(`估算编译后 wxpkg_size ${estimate} B 超过目标 ${ESTIMATE_TARGET} B`);

    return {
        ok: issues.length === 0,
        issues,
        files: files.length,
        raw,
        byExt,
        setting: {
            minified: setting.minified,
            ignoreUploadUnusedFiles: setting.ignoreUploadUnusedFiles,
            minifyWXSS: setting.minifyWXSS,
        },
        jsRaw,
        jsCompiledEstimate,
        imageBytes,
        nonJsOverhead,
        estimate,
        estimateMarginVsTarget: ESTIMATE_TARGET - estimate,
        estimateMarginVsLimit: UPLOAD_LIMIT - estimate,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const idx = process.argv.indexOf("--dist");
    const distDir = idx >= 0 && process.argv[idx + 1] ? path.resolve(process.argv[idx + 1]) : path.join(root, "dist", "build", "mp-weixin");
    const r = computeUploadEstimate(distDir);
    if (!r.files && r.issues.length && !r.estimate) {
        console.error("[estimate-upload-size]", r.issues.join("; "));
        process.exit(1);
    }
    console.log(`[estimate-upload-size] dist ${path.relative(root, distDir)}：${r.files} 个文件 ${r.raw} B（${(r.raw / 1024).toFixed(1)} KB，兜底红线 ${DIST_RAW_MAX} B）`);
    console.log(`  setting: minified=${r.setting.minified} ignoreUploadUnusedFiles=${r.setting.ignoreUploadUnusedFiles} minifyWXSS=${r.setting.minifyWXSS}`);
    console.log(`  JS 非 cloudfunctions 磁盘 ${r.jsRaw} B → 估算编译后 ${r.jsCompiledEstimate} B（含 helpers ${SWC_HELPERS_BYTES} B）`);
    console.log(`  图片 ${r.imageBytes} B；非 JS 编译开销 ${r.nonJsOverhead} B`);
    console.log(`  估算上传 wxpkg_size ≈ ${r.estimate} B（${(r.estimate / 1024).toFixed(1)} KB）｜距目标 ${ESTIMATE_TARGET} 余 ${r.estimateMarginVsTarget} B｜距 2MB 上限余 ${r.estimateMarginVsLimit} B`);
    if (r.issues.length) {
        for (const issue of r.issues) console.error("  ✘", issue);
        process.exit(1);
    }
    console.log("  ✔ 上传设置齐全，dist 原始体积与估算编译后体积均达标");
}
