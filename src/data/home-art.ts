/**
 * home-art — 首页新设计稿的透明矢量素材（按素材包原造型重绘，非抠图）
 *
 * 全部为手写 SVG 字符串，经 svgToDataUrl 转 data URL 供 <image :src> 使用，
 * 与现有宠物系统（desktop-pets）同一套渲染方式，保证小程序端透明底、边缘干净。
 * 不做任何带背景/阴影的矩形 PNG 裁切图。
 */

import { svgToDataUrl } from "@/data/desktop-pets";

const OUTLINE = "#2B1B16";
const INK = "#1A1A1A";

/** 把 SVG 字符串转成 <image> 可用的 data URL */
export function artSrc(svg: string): string {
    return svgToDataUrl(svg);
}

/** 粉色吉祥物表情（随情绪天气切换，也承接戳一戳弹跳） */
export type MascotExpression = "idle" | "happy" | "wave" | "sleep" | "heart";

function mascotEye(cx: number, expression: MascotExpression): string {
    const rim = `<ellipse cx="${cx}" cy="102" rx="15" ry="19" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="7"/>`;
    if (expression === "sleep") {
        return `${rim}<path d="M ${cx - 9} 104 Q ${cx} 109, ${cx + 9} 104" stroke="${OUTLINE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
    if (expression === "happy") {
        return `${rim}<path d="M ${cx} 95 L ${cx + 3} 100 L ${cx + 8} 103 L ${cx + 3} 106 L ${cx} 111 L ${cx - 3} 106 L ${cx - 8} 103 L ${cx - 3} 100 Z" fill="#FFD23B" stroke="#B47A30" stroke-width="1.2"/>`;
    }
    if (expression === "heart") {
        return `${rim}<path d="M ${cx} 99 C ${cx - 2.6} 96.5, ${cx - 5.8} 97, ${cx - 5.8} 100.3 C ${cx - 5.8} 104, ${cx} 108.5, ${cx} 108.5 C ${cx} 108.5, ${cx + 5.8} 104, ${cx + 5.8} 100.3 C ${cx + 5.8} 97, ${cx + 2.6} 96.5, ${cx} 99 Z" fill="#E54F6B"/>`;
    }
    if (expression === "wave") {
        return `${rim}<path d="M ${cx - 7.5} 105 Q ${cx} 94, ${cx + 7.5} 105" stroke="${OUTLINE}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    }
    // idle（默认）：黑瞳 + 高光
    return `${rim}<ellipse cx="${cx}" cy="103" rx="10" ry="14" fill="${INK}"/><circle cx="${cx - 4}" cy="94" r="4.4" fill="#FFFFFF"/><circle cx="${cx + 3}" cy="108" r="1.8" fill="#FFFFFF"/>`;
}

function mascotMouth(expression: MascotExpression): string {
    if (expression === "sleep") {
        return `<ellipse cx="100" cy="130" rx="4.5" ry="3.5" stroke="${OUTLINE}" stroke-width="4" fill="none"/>`;
    }
    if (expression === "happy" || expression === "heart" || expression === "wave") {
        return `<path d="M88 128 Q 100 139, 112 128" stroke="${OUTLINE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
    return `<path d="M88 128 Q 94 134, 100 128 Q 106 134, 112 128" stroke="${OUTLINE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
}

/** 粉色吉祥物（新主角，主姿态，按表情切换眼睛/嘴巴） */
export function mascotSvg(expression: MascotExpression = "idle"): string {
    const zzz =
        expression === "sleep"
            ? `<path d="M128 60 L138 60 L128 68 L138 68" stroke="${OUTLINE}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
            : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
<g stroke="${OUTLINE}" stroke-width="8" stroke-linejoin="round">
<ellipse cx="62" cy="58" rx="26" ry="28" fill="#F5A4BE"/>
<ellipse cx="138" cy="58" rx="26" ry="28" fill="#F5A4BE"/>
<ellipse cx="62" cy="60" rx="13" ry="15" fill="#E07FA2"/>
<ellipse cx="138" cy="60" rx="13" ry="15" fill="#E07FA2"/>
</g>
<path d="M100 52 C 62 52, 44 78, 44 116 C 44 156, 66 180, 100 180 C 134 180, 156 156, 156 116 C 156 78, 138 52, 100 52 Z" fill="#F5A4BE" stroke="${OUTLINE}" stroke-width="8" stroke-linejoin="round"/>
<path d="M95 46 Q 97 34, 100 46" stroke="${OUTLINE}" stroke-width="6" stroke-linecap="round" fill="none"/>
<path d="M102 46 Q 105 36, 108 46" stroke="${OUTLINE}" stroke-width="6" stroke-linecap="round" fill="none"/>
<ellipse cx="100" cy="150" rx="34" ry="30" fill="#FFE4EE"/>
${mascotEye(78, expression)}
${mascotEye(122, expression)}
${mascotMouth(expression)}
<ellipse cx="62" cy="126" rx="13" ry="7" fill="#FF9DB4" opacity="0.75"/>
<ellipse cx="138" cy="126" rx="13" ry="7" fill="#FF9DB4" opacity="0.75"/>
<ellipse cx="70" cy="168" rx="15" ry="11" fill="#F5A4BE" stroke="${OUTLINE}" stroke-width="7"/>
<ellipse cx="130" cy="168" rx="15" ry="11" fill="#F5A4BE" stroke="${OUTLINE}" stroke-width="7"/>
${zzz}
</svg>`;
}

/** 像素机器人（黑底横幅主角） */
export function robotSvg(): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 170" width="200" height="170">
<rect x="34" y="54" width="132" height="96" fill="#D9D9D9" stroke="${INK}" stroke-width="7"/>
<rect x="30" y="46" width="12" height="30" rx="3" fill="#E8E8E8" stroke="${INK}" stroke-width="6"/>
<rect x="46" y="30" width="8" height="22" fill="${INK}"/>
<rect x="44" y="12" width="16" height="14" rx="4" fill="#E8E8E8" stroke="${INK}" stroke-width="5"/>
<rect x="50" y="66" width="100" height="58" fill="#2A2A2A"/>
<rect x="62" y="78" width="16" height="18" fill="#3FE05A"/>
<rect x="66" y="74" width="8" height="26" fill="#3FE05A"/>
<rect x="102" y="76" width="20" height="22" fill="#3FE05A"/>
<rect x="108" y="72" width="8" height="30" fill="#3FE05A"/>
<rect x="46" y="150" width="108" height="10" fill="#B4B4B4" stroke="${INK}" stroke-width="5"/>
<rect x="14" y="26" width="16" height="10" fill="#3FE05A" stroke="${INK}" stroke-width="5"/>
<rect x="20" y="18" width="12" height="8" fill="#3FE05A" stroke="${INK}" stroke-width="5"/>
<rect x="170" y="30" width="12" height="26" fill="#3FE05A" stroke="${INK}" stroke-width="5"/>
<rect x="176" y="24" width="8" height="12" fill="#3FE05A" stroke="${INK}" stroke-width="5"/>
<path d="M166 96 L178 90 L178 96 L190 90 L190 110 L178 104 L178 110 L166 104 Z" fill="#3FE05A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
</svg>`;
}

/** 今日选项功能图标（每日一题 / 放松一下 / 内耗小测）与数据卡小图标 */
export function homeIcon(kind: "daily" | "relax" | "quiz" | "calendar" | "flame"): string {
    if (kind === "daily") {
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
<g stroke="#F2A93B" stroke-width="7" stroke-linecap="round">
<line x1="48" y1="8" x2="48" y2="17"/>
<line x1="76" y1="20" x2="70" y2="27"/>
<line x1="88" y1="48" x2="79" y2="48"/>
<line x1="76" y1="76" x2="70" y2="69"/>
<line x1="48" y1="88" x2="48" y2="79"/>
<line x1="20" y1="76" x2="26" y2="69"/>
<line x1="8" y1="48" x2="17" y2="48"/>
<line x1="20" y1="20" x2="26" y2="27"/>
</g>
<circle cx="48" cy="48" r="26" fill="#FFD23B" stroke="${INK}" stroke-width="5"/>
<circle cx="40" cy="45" r="3.2" fill="${INK}"/>
<circle cx="57" cy="43" r="3.2" fill="${INK}"/>
<path d="M40 53 Q48 60 57 53" stroke="${INK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
<circle cx="35" cy="52" r="3.4" fill="#FF9DB4" opacity="0.8"/>
<circle cx="62" cy="50" r="3.4" fill="#FF9DB4" opacity="0.8"/>
</svg>`;
    }
    if (kind === "relax") {
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
<rect x="8" y="14" width="12" height="52" rx="6" fill="#E8B34B" stroke="${INK}" stroke-width="5"/>
<rect x="8" y="60" width="80" height="12" rx="6" fill="#C98A3B" stroke="${INK}" stroke-width="5"/>
<path d="M30 60 L30 46 Q30 38 40 38 L84 38 Q92 38 92 46 L92 60 Z" fill="#5BB8E8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
<rect x="18" y="42" width="14" height="12" rx="5" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>
<circle cx="46" cy="32" r="13" fill="#F5A4BE" stroke="${INK}" stroke-width="5"/>
<path d="M41 32 Q43 34 45 32" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path d="M49 32 Q51 34 53 32" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</svg>`;
    }
    if (kind === "quiz") {
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
<rect x="10" y="74" width="76" height="8" rx="4" fill="${INK}"/>
<rect x="16" y="52" width="18" height="22" rx="5" fill="#54C07A" stroke="${INK}" stroke-width="4"/>
<rect x="39" y="38" width="18" height="36" rx="5" fill="#4A90D9" stroke="${INK}" stroke-width="4"/>
<rect x="62" y="24" width="18" height="50" rx="5" fill="#3CC6D9" stroke="${INK}" stroke-width="4"/>
</svg>`;
    }
    if (kind === "calendar") {
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<rect x="8" y="14" width="48" height="42" rx="9" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>
<path d="M8 22 Q8 14 17 14 L47 14 Q56 14 56 22 L56 26 L8 26 Z" fill="#CC4B37" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
<rect x="20" y="5" width="6" height="12" rx="3" fill="${INK}"/>
<rect x="38" y="5" width="6" height="12" rx="3" fill="${INK}"/>
<circle cx="21" cy="38" r="3" fill="${INK}"/>
<circle cx="32" cy="38" r="3" fill="${INK}"/>
<circle cx="43" cy="38" r="3" fill="${INK}"/>
<circle cx="21" cy="50" r="3" fill="#CC4B37"/>
<circle cx="32" cy="50" r="3" fill="#CC4B37"/>
<circle cx="43" cy="50" r="3" fill="#CC4B37"/>
</svg>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<path d="M32 6 C 20 22, 14 32, 14 42 C 14 54, 22 60, 32 60 C 42 60, 50 54, 50 42 C 50 32, 44 22, 32 6 Z" fill="#FF8A3C" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
<path d="M32 22 C 25 30, 21 37, 21 44 C 21 52, 26 56, 32 56 C 38 56, 43 52, 43 44 C 43 37, 39 30, 32 22 Z" fill="#FFD23B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
</svg>`;
}
