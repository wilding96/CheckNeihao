/**
 * home-art — 首页素材入口（素材包原图透明化产物）
 *
 * 所有 PNG 由 scripts/process-home-assets.mjs 从素材包
 * （E:\dylan日常\check\neihao_asset_pack）透明化 + 按展示尺寸 2x~3x 收敛后
 * 生成到 src/static/home-art/，这里统一 import 成可用的 src 字符串。
 * 透明底、边缘干净，供 <image :src> 使用（与现有静态图同一套方式）。
 */

import mascotMain from "@/static/home-art/mascot_main.png";
import mascotBack from "@/static/home-art/mascot_back.png";
import mascotPeek from "@/static/home-art/mascot_peek.png";
import mascotStar from "@/static/home-art/mascot_star.png";
import wordmark from "@/static/home-art/brand_wordmark.png";
import startButton from "@/static/home-art/start_button.png";
import heroMarks from "@/static/home-art/hero_marks.png";
import robot from "@/static/home-art/pixel_robot.png";
import iconSun from "@/static/home-art/icon_sun.png";
import iconBed from "@/static/home-art/icon_bed.png";
import iconPlanet from "@/static/home-art/icon_planet.png";
import iconChart from "@/static/home-art/icon_chart.png";
import iconTrophy from "@/static/home-art/icon_trophy.png";
import iconCalendar from "@/static/home-art/icon_calendar.png";
import iconFlame from "@/static/home-art/icon_flame.png";
import mascotCheer from "@/static/home-art/mascot_cheer.png";
import iconRainbow from "@/static/home-art/icon_rainbow.png";
import iconRainbowSquare from "@/static/home-art/icon_rainbow_square.png";
import startButtonDone from "@/static/home-art/start_button_done.png";
import weatherSunny from "@/static/home-art/weather-sunny.png";
import weatherBreeze from "@/static/home-art/weather-breeze.png";
import weatherCloudy from "@/static/home-art/weather-cloudy.png";
import weatherRain from "@/static/home-art/weather-rain.png";
import weatherStorm from "@/static/home-art/weather-storm.png";
import iconLocker from "@/static/home-art/icon_locker.png";
import iconWeatherBottle from "@/static/home-art/icon_weather_bottle.png";
import iconPopup from "@/static/home-art/icon_popup.png";

/** 吉祥物姿态（对应素材包 4 张原图） */
export type MascotPose = "main" | "back" | "peek" | "star";

export const MASCOT: Record<MascotPose, string> = {
    main: mascotMain,
    back: mascotBack,
    peek: mascotPeek,
    star: mascotStar,
};

/** 品牌词标（黑字 + 白贴纸描边 + 黄色 swoosh/射线） */
export const WORDMARK_SRC = wordmark;
/** 「开始实验」黑胶囊按钮（含黄包边 + 右上黄射线） */
export const START_BUTTON_SRC = startButton;
/** 已答态「看今日诊断」按钮（1223 P0 切图，430×148，与 START_BUTTON_SRC 同尺寸同盒子） */
export const START_BUTTON_DONE_SRC = startButtonDone;

/** 情绪天气 5 个选项图标（1223 P0 切图，64×64） */
export const WEATHER_ICON: Record<"sunny" | "breeze" | "cloudy" | "rain" | "storm", string> = {
    sunny: weatherSunny,
    breeze: weatherBreeze,
    cloudy: weatherCloudy,
    rain: weatherRain,
    storm: weatherStorm,
};
/** 黄卡右上角两个黄色「!!」贴纸（scripts/generate-home-marks.mjs 生成） */
export const HERO_MARKS_SRC = heroMarks;
/** 像素机器人（黑色横幅主角） */
export const ROBOT_SRC = robot;

/** 每日一题挑战完成屏：大笑举双臂粉仓鼠（scripts/process-daily-assets.mjs 从设计稿裁切透明化） */
export const HAPPY_MASCOT_SRC = mascotCheer;
/** 每日一题今日诊断屏：内耗正常档彩虹图标（同上裁切透明化） */
export const ICON_RAINBOW_SRC = iconRainbow;
/** 首页「今日选项 · 心情卡」方版彩虹贴纸图标（scripts/generate-home-rainbow-icon.mjs 生成） */
export const ICON_RAINBOW_SQUARE_SRC = iconRainbowSquare;

/** 功能 / 数据卡小图标 */
export type HomeIconKind =
    | "daily"
    | "relax"
    | "planet"
    | "quiz"
    | "trophy"
    | "calendar"
    | "flame"
    | "locker"
    | "weatherjar"
    | "popup";
export const HOME_ICON: Record<HomeIconKind, string> = {
    daily: iconSun,
    relax: iconBed,
    planet: iconPlanet,
    quiz: iconChart,
    trophy: iconTrophy,
    calendar: iconCalendar,
    flame: iconFlame,
    locker: iconLocker,
    weatherjar: iconWeatherBottle,
    popup: iconPopup,
};
