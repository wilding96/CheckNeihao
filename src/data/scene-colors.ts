/**
 * scene-colors — 场景主题色（答题页 / 每日页背景共用）
 *
 * base：场景浅色（背景基准，与首页场景卡同色系）
 * deep：内耗累积终点色（比 base 深约 10%，用于答题页"越答越沉"效果）
 */

export interface SceneColor {
  base: string;
  deep: string;
}

export const SCENE_COLORS: Record<string, SceneColor> = {
  work: { base: "#e3eaf4", deep: "#cdd9ea" },
  study: { base: "#faf3d8", deep: "#efe0b0" },
  family: { base: "#fbeae4", deep: "#f3d5c9" },
  life: { base: "#e6f7ef", deep: "#cfe9db" },
  love: { base: "#fce4ec", deep: "#f6cddc" },
  mix: { base: "#f9f8f6", deep: "#e8e5df" },
};

/** 兜底：米白纸色 */
export const DEFAULT_SCENE_COLOR: SceneColor = {
  base: "#f9f8f6",
  deep: "#e8e5df",
};

/** 线性插值两个十六进制色（t: 0~1），返回 rgb() 字符串 */
export function mixColor(a: string, b: string, t: number): string {
  const clampT = Math.max(0, Math.min(1, t));
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * clampT));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}
