// 把仓库根目录的 cloudfunctions 同步到 mp-weixin 构建产物，
// 并在 project.config.json 注入 cloudfunctionRoot，供微信开发者工具识别。
// 用法：npm run sync:cloud
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "cloudfunctions");
const targets = [
  path.join(root, "dist", "dev", "mp-weixin"),
  path.join(root, "dist", "build", "mp-weixin"),
];

// 上传设置（item 84）：DevTools 上传校验的是「上传时编译后的源码包」wxpkg_size ≤ 2MB，
// 不是 dist 磁盘大小。不写这几项时 dist 的 setting 是 es6:true + minified:false，
// DevTools 会用 SWC 把 uni-app 已压缩的 ES6+ JS 转 ES5 且不再压缩（实测 60 个 JS 349,646 → 685,925 B），
// 直接超出 2MB（errcode 80051）。这里强制合并并回读断言，避免 uni 构建重置或 manifest 不合并导致设置丢失：
// - minified: true → SWC compress + mangle（实测 685,925 → 383,361 B，省 ≈302KB）
// - ignoreUploadUnusedFiles: true → 上传时忽略未被引用的静态文件
// - minifyWXSS: true → 压缩 WXSS（约省 4.5KB）
const UPLOAD_SETTINGS = {
  minified: true,
  ignoreUploadUnusedFiles: true,
  minifyWXSS: true,
};
const UPLOAD_SETTING_KEYS = Object.keys(UPLOAD_SETTINGS);

if (!fs.existsSync(src)) {
  console.error("[sync-cloud] 未找到 cloudfunctions 目录");
  process.exit(1);
}

let synced = 0;
for (const target of targets) {
  if (!fs.existsSync(target)) continue;

  fs.cpSync(src, path.join(target, "cloudfunctions"), { recursive: true });

  const cfgPath = path.join(target, "project.config.json");
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    cfg.cloudfunctionRoot = "cloudfunctions/";
    cfg.setting = { ...(cfg.setting || {}), ...UPLOAD_SETTINGS };
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");

    // 回读断言：任一项没真正写进 dist project.config.json 就让构建失败
    const written = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    const missing = Object.entries(UPLOAD_SETTINGS).filter(
      ([key, value]) => !written.setting || written.setting[key] !== value,
    );
    if (missing.length > 0) {
      console.error(
        `[sync-cloud] ${path.relative(root, cfgPath)} setting 未生效：` +
          missing.map(([key, value]) => `${key}=${value}`).join(", "),
      );
      process.exit(1);
    }

    // project.private.config.json 优先级高于 project.config.json：
    // 不允许它覆盖这几项（值相同视为无害；出现不同值则构建失败，避免上传设置被悄悄改回去）
    const privatePath = path.join(target, "project.private.config.json");
    if (fs.existsSync(privatePath)) {
      const priv = JSON.parse(fs.readFileSync(privatePath, "utf8"));
      const privSetting = priv && typeof priv.setting === "object" && priv.setting ? priv.setting : {};
      const conflicting = UPLOAD_SETTING_KEYS.filter(
        (key) => Object.prototype.hasOwnProperty.call(privSetting, key) && privSetting[key] !== UPLOAD_SETTINGS[key],
      );
      if (conflicting.length > 0) {
        console.error(
          `[sync-cloud] ${path.relative(root, privatePath)} 覆盖了上传设置：` +
            conflicting.map((key) => `${key}=${JSON.stringify(privSetting[key])}`).join(", ") +
            "（请从私有配置移除这些键，避免覆盖 dist project.config.json）",
        );
        process.exit(1);
      }
    }

    console.log(
      `[sync-cloud] 上传设置已写入 ${path.relative(root, cfgPath)}：` +
        UPLOAD_SETTING_KEYS.map((key) => `${key}=${written.setting[key]}`).join(" "),
    );
  }

  synced += 1;
  console.log(`[sync-cloud] 已同步到 ${path.relative(root, target)}`);
}

if (synced === 0) {
  console.error("[sync-cloud] 没找到 mp-weixin 构建产物，请先运行 npm run dev:mp-weixin");
  process.exit(1);
}
