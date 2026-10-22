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
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
  }

  synced += 1;
  console.log(`[sync-cloud] 已同步到 ${path.relative(root, target)}`);
}

if (synced === 0) {
  console.error("[sync-cloud] 没找到 mp-weixin 构建产物，请先运行 npm run dev:mp-weixin");
  process.exit(1);
}
