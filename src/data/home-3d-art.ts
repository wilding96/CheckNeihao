/**
 * home-3d-art — 首页 3D 重做素材入口
 *
 * 7 张 3D 单件由 scripts/process-home3d-assets.mjs 从
 * F:/我的南京/素材/1228/neihao-3d 的透明底 Gemini 原图处理生成
 * （unspill 去暖灰 → 裁 alpha 包围盒 → 预乘下采样 → 256 色索引量化，底框带误差扩散抖动）。
 * 词标 wordmark.png 由 scripts/generate-home3d-wordmark.ps1 用系统字体 STHUPO 渲染。
 * 产物位于 src/static/home-3d/，合计约 373KB。
 */

import tray from "@/static/home-3d/tray.png";
import hamster from "@/static/home-3d/hamster.png";
import startButton from "@/static/home-3d/start-button.png";
import cloud from "@/static/home-3d/cloud.png";
import consoleArt from "@/static/home-3d/console.png";
import bottle from "@/static/home-3d/bottle.png";
import robot from "@/static/home-3d/robot.png";
import wordmark from "@/static/home-3d/wordmark.png";

export const HOME3D_ART = {
    /** 黄色 3D 底框 / 托盘（Hero 最远层） */
    tray,
    /** 粉仓鼠（腔内，被托盘开口下沿裁切） */
    hamster,
    /** 深棕胶囊「▶ 开始实验 >」主按钮（未答态） */
    startButton,
    /** 雨云雨滴（情绪天气入口） */
    cloud,
    /** 复古掌机（解压释放入口） */
    console: consoleArt,
    /** 星云玻璃瓶（情绪寄存入口） */
    bottle,
    /** 小机器人（状态行左侧） */
    robot,
    /** 3D 词标「内耗实验室」 */
    wordmark,
};
