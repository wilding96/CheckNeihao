/**
 * 猫咪生成器 composable
 *
 * 用法:
 *   const { svg, genome, randomize } = useCatGenerator()
 *   randomize()  // 生成一只新猫
 *   svg.value    // → "data:image/svg+xml,..." 可直接用在 <image :src="svg" />
 *
 * 也可以指定基因组:
 *   const cat = useCatGenerator({ srcIdx: 6, morphIdx: 0, strength: 3.2, ... })
 */

import { ref, computed } from "vue";
import { SPLIT_CATS, type CatSource } from "@/data/split-cats";
import { GENEPOOL, type CatGenome } from "@/data/cat-genepool";

// ===== 配色方案 =====
export interface ColorScheme {
  name: string
  colors: string[]
}

export const SCHEMES: ColorScheme[] = [
  { name: "橘猫", colors: ["#EB9F27","#E2841B","#F9A941","#F9EFDD","#643A0B","#3A2916","#F4A13E"] },
  { name: "灰猫", colors: ["#9A9995","#675B4C","#D5A183","#F7F0E3","#4F3B22","#1A1511","#EAB8AA"] },
  { name: "奶油", colors: ["#F8ECD2","#827560","#F4A13E","#FBEFDD","#5E5139","#3A2916","#F0B693"] },
  { name: "黑猫", colors: ["#3A2916","#5E5139","#A39683","#8B7D68","#1A1511","#010101","#675B4C"] },
  { name: "虎斑", colors: ["#D4A056","#B5843E","#F5B85A","#F5E6C8","#7A5C2E","#3A2916","#E8A060"] },
  { name: "三花", colors: ["#F0A030","#3A2916","#E8D5B0","#F5E6C8","#B08040","#1A1511","#D49050"] },
];

// ===== 异色方案 (稀有品种花纹) =====
export const RARE_SCHEMES: ColorScheme[] = [
  { name: "异色·虎斑", colors: ["#FFF0D0","#8B5E20","#D49030","#E8B860","#FFF8E8","#3A2008","#C88028"] },
  { name: "异色·三花", colors: ["#FFFFFF","#1A1A1A","#D49030","#F5E0C0","#FFF8F0","#2A2A2A","#C06020"] },
  { name: "异色·缅因", colors: ["#F5E6C8","#5C3A1E","#A0693D","#E8CBA0","#F0E0C8","#2A1508","#C8914A"] },
  { name: "异色·美短", colors: ["#F0F0F0","#4A4A4A","#A8A8A0","#D0D0C8","#E8E8E0","#1A1A1A","#B8B0A0"] },
  { name: "异色·暹罗", colors: ["#F5E8D0","#4A3020","#C8B8A0","#F0E0D0","#FAF0E0","#1A0A05","#8B6548"] },
  { name: "异色·奶牛", colors: ["#FFFFFF","#1A1A1A","#3A3A3A","#F0F0E8","#F8F8F8","#0A0A0A","#606060"] },
  { name: "异色·金吉拉", colors: ["#FFF8F0","#8B7858","#C8B898","#EDE0D0","#F8F0E8","#2A2018","#B8A080"] },
  { name: "异色·玳瑁", colors: ["#F0D0B0","#4A2010","#C08040","#E8C8A8","#F8E8D8","#1A0800","#A06030"] },
];

/** 全部配色（普通 + 异色） */
export const ALL_SCHEMES: ColorScheme[] = [...SCHEMES, ...RARE_SCHEMES];

/** 判断是否为异色方案 */
export function isShinyScheme(schemeIdx: number): boolean {
  return schemeIdx >= SCHEMES.length;
}

// ===== 稀有度分层（SR / SSR / UR）=====
export type RarityKey = "SR" | "SSR" | "UR";

const RARE_META: { rarity: RarityKey; title: string }[] = [
  { rarity: "SR", title: "机械虎斑" },
  { rarity: "SR", title: "赛博三花" },
  { rarity: "UR", title: "霓虹缅因" },
  { rarity: "SR", title: "蒸汽美短" },
  { rarity: "SR", title: "午夜暹罗" },
  { rarity: "SSR", title: "量子奶牛" },
  { rarity: "SSR", title: "白银金吉拉" },
  { rarity: "SSR", title: "熔岩玳瑁" },
];

export function getCatRarity(schemeIdx: number): RarityKey | null {
  if (schemeIdx < SCHEMES.length) return null;
  const rareIdx = schemeIdx - SCHEMES.length;
  return RARE_META[rareIdx % RARE_META.length]?.rarity ?? "SR";
}

export function getCatTitle(schemeIdx: number): string {
  if (schemeIdx < SCHEMES.length) return "";
  const rareIdx = schemeIdx - SCHEMES.length;
  return RARE_META[rareIdx % RARE_META.length]?.title ?? "异色猫咪";
}

/** 按是否解锁稀有池分层抽取 schemeIdx：普通 70% / SR 16% / SSR 10% / UR 4% */
function rollSchemeIdx(rareUnlocked: boolean): number {
  const r = Math.random();
  if (rareUnlocked) {
    if (r < 0.06) return SCHEMES.length + 2; // UR：霓虹缅因
    if (r < 0.20) return SCHEMES.length + 5 + Math.floor(Math.random() * 3); // SSR：5/6/7
    if (r < 0.40) {
      const sr = [0, 1, 3, 4];
      return SCHEMES.length + sr[Math.floor(Math.random() * sr.length)];
    }
    return Math.floor(Math.random() * SCHEMES.length);
  }
  // 未解锁：10% 彩蛋稀有（偶遇，激发解锁欲望）
  if (r < 0.10) {
    return SCHEMES.length + Math.floor(Math.random() * RARE_SCHEMES.length);
  }
  return Math.floor(Math.random() * SCHEMES.length);
}

// ===== SVG 滤镜变形预设 =====
export interface MorphPreset {
  name: string
  freq: string
  scale: string
  octaves: string
}

export const MORPH_PRESETS: MorphPreset[] = [
  { name: "微扭", freq: "0.015", scale: "6",  octaves: "3" },
  { name: "荡漾", freq: "0.025", scale: "10", octaves: "2" },
  { name: "软泥", freq: "0.035", scale: "12", octaves: "4" },
  { name: "胖头", freq: "0.012", scale: "14", octaves: "2" },
  { name: "波浪", freq: "0.018", scale: "18", octaves: "3" },
  { name: "懒散", freq: "0.008", scale: "20", octaves: "2" },
];

// ===== 工具函数 =====
function seededRandom(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

// ===== 颜色映射 =====
function colorFromPath(fill: string, schemeColors: string[]): string {
  if (!fill || fill === "none" || fill === "#010101" || fill === "#000") return schemeColors[5];
  if (fill === "#3A2916") return schemeColors[5];
  if (fill === "#1A1511") return schemeColors[5];
  const hex = fill.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const lum = (r * 299 + g * 587 + b * 114) / 1000;
  if (lum < 50) return schemeColors[5];
  if (lum < 100) return schemeColors[1];
  if (lum < 160) return schemeColors[2] || schemeColors[3];
  if (lum < 200) return schemeColors[3] || schemeColors[4];
  return schemeColors[3] || schemeColors[0];
}

// ===== SVG 路径解析与变形 =====
interface PathSegment {
  cmd: string
  nums: number[]
}

function parsePathCommands(d: string): PathSegment[] {
  const segments: PathSegment[] = [];
  const regex = /([MmLlHhVvCcSsQqTtAaZz])\s*([^MmLlHhVvCcSsQqTtAaZz]*)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(d)) !== null) {
    const cmd = m[1];
    const nums = m[2]
      .trim()
      .split(/[\s,]+/)
      .filter((s) => s !== "")
      .map(Number);
    if (nums.length > 0) segments.push({ cmd, nums });
  }
  return segments;
}

function morphPath(d: string, strength: number, rand: () => number): string {
  const segments = parsePathCommands(d);
  if (segments.length === 0) return d;

  const newSegments: { cmd: string; nums: number[] }[] = segments.map((seg) => {
    const newNums: number[] = [];
    let i = 0;
    while (i < seg.nums.length) {
      if ((seg.cmd === "a" || seg.cmd === "A") && seg.nums.length - i >= 7) {
        newNums.push(
          seg.nums[i],
          seg.nums[i + 1],
          seg.nums[i + 2],
          seg.nums[i + 3],
          seg.nums[i + 4],
          seg.nums[i + 5] + (rand() - 0.5) * strength,
          seg.nums[i + 6] + (rand() - 0.5) * strength,
        );
        i += 7;
      } else if (seg.cmd === "h" || seg.cmd === "H") {
        newNums.push(seg.nums[i] + (rand() - 0.5) * strength * 0.5);
        i += 1;
      } else if (seg.cmd === "v" || seg.cmd === "V") {
        newNums.push(seg.nums[i] + (rand() - 0.5) * strength * 0.5);
        i += 1;
      } else {
        newNums.push(
          seg.nums[i] + (rand() - 0.5) * strength,
          i + 1 < seg.nums.length
            ? seg.nums[i + 1] + (rand() - 0.5) * strength
            : seg.nums[i],
        );
        i += 2;
      }
    }
    return { cmd: seg.cmd, nums: newNums };
  });

  return newSegments.map((s) => s.cmd + s.nums.join(",")).join(" ");
}

// ===== 核心: 猫咪 SVG 生成 =====
export function buildCatSvg(genome: CatGenome): string {
  const src = SPLIT_CATS[genome.srcIdx % SPLIT_CATS.length];
  const scheme = ALL_SCHEMES[genome.schemeIdx % ALL_SCHEMES.length];
  const morph = MORPH_PRESETS[genome.morphIdx % MORPH_PRESETS.length];

  const vb = src.viewBox.split(" ").map(Number);
  const [vbx, vby, vbw, vbh] = vb;

  const mirrorXform = genome.mirror
    ? `translate(${vbx + vbw / 2},0) scale(-1,1) translate(${-(vbx + vbw / 2)},0)`
    : "";

  // 确定性种子: 同一基因组永远生成一样的结果
  const seedSrc =
    genome.srcIdx * 100 +
    genome.morphIdx * 10 +
    Math.round(genome.strength * 10) +
    (genome.mirror ? 5000 : 0);
  const rand = seededRandom(seedSrc);

  const svgPaths = src.paths
    .map((p) => {
      const mapped = colorFromPath(p.fill, scheme.colors);
      const mp = morphPath(p.d, genome.strength, rand);
      return `<path fill="${mapped}" d="${mp}"/>`;
    })
    .join("\n");

  const filterSeed = genome.srcIdx * 1000 + genome.morphIdx * 100 + Math.round(genome.strength * 5);

  return `<svg xmlns="http://www.w3.org/2000/svg"
    viewBox="${vbx} ${vby} ${vbw} ${vbh}"
    width="${vbw}" height="${vbh}">
  <defs>
    <filter id="morph" x="-12%" y="-12%" width="124%" height="124%">
      <feTurbulence type="fractalNoise"
        baseFrequency="${morph.freq}"
        numOctaves="${morph.octaves}"
        result="n" seed="${filterSeed}"/>
      <feDisplacementMap in="SourceGraphic" in2="n"
        scale="${morph.scale}"
        xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
  <g transform="${mirrorXform}" filter="url(#morph)">
    <g transform="translate(${vbx + vbw / 2},${vby + vbh / 2})
      scale(${genome.sx},${genome.sy})
      translate(${-(vbx + vbw / 2)},${-(vby + vbh / 2)})">
      ${svgPaths}
    </g>
  </g>
</svg>`;
}

// ===== 把 SVG 字符串转为 data URL（可在 <image :src> 中使用） =====
export function svgToDataUrl(svg: string): string {
  const encoded = encodeURIComponent(svg);
  return `data:image/svg+xml,${encoded}`;
}

// ===== 随机基因组生成 =====
export function randomGenome(forceShiny = false): CatGenome {
  return {
    srcIdx: Math.floor(Math.random() * SPLIT_CATS.length),
    morphIdx: Math.floor(Math.random() * MORPH_PRESETS.length),
    strength: 1.5 + Math.random() * 5,
    sx: 0.85 + Math.random() * 0.3,
    sy: 0.85 + Math.random() * 0.3,
    rot: (Math.random() - 0.5) * 10,
    mirror: Math.random() > 0.5,
    schemeIdx: rollSchemeIdx(forceShiny),
  };
}

function mutateGenome(g: CatGenome, forceShiny = false): CatGenome {
  return {
    srcIdx:
      Math.random() < 0.3 ? Math.floor(Math.random() * SPLIT_CATS.length) : g.srcIdx,
    morphIdx:
      Math.random() < 0.35 ? Math.floor(Math.random() * MORPH_PRESETS.length) : g.morphIdx,
    strength: clamp(g.strength * (0.7 + Math.random() * 0.6), 0.8, 8),
    sx: clamp(g.sx * (0.82 + Math.random() * 0.36), 0.7, 1.3),
    sy: clamp(g.sy * (0.82 + Math.random() * 0.36), 0.7, 1.3),
    rot: clamp(g.rot + (Math.random() - 0.5) * 6, -12, 12),
    mirror: Math.random() < 0.2 ? !g.mirror : g.mirror,
    schemeIdx: Math.random() < 0.5 ? rollSchemeIdx(forceShiny) : g.schemeIdx,
  };
}

export function breedGenome(pool: CatGenome[], forceShiny = false): { genome: CatGenome; fromPool: boolean } {
  if (pool.length > 0 && Math.random() < 0.6) {
    const parent = pool[Math.floor(Math.random() * pool.length)];
    return { genome: mutateGenome(parent, forceShiny), fromPool: true };
  }
  return { genome: randomGenome(forceShiny), fromPool: false };
}

// ===== Vue Composable =====
export function useCatGenerator(initialGenome?: CatGenome, forceShiny = false) {
  const pool = [...GENEPOOL];
  const g = initialGenome || (pool.length > 0 ? breedGenome(pool, forceShiny).genome : randomGenome(forceShiny));
  const genome = ref<CatGenome>(g);
  const svg = computed(() => svgToDataUrl(buildCatSvg(genome.value)));
  const isShiny = computed(() => isShinyScheme(genome.value.schemeIdx));
  const rarity = computed(() => getCatRarity(genome.value.schemeIdx));
  const title = computed(() => getCatTitle(genome.value.schemeIdx));
  const shinyForced = ref(forceShiny);

  function randomize(): CatGenome {
    const result = breedGenome(pool, shinyForced.value);
    genome.value = result.genome;
    return result.genome;
  }

  function setForceShiny(v: boolean) {
    shinyForced.value = v;
  }

  return { svg, genome, randomize, isShiny, rarity, title, setForceShiny };
}

// ===== 把猫绘制到 2d canvas（供海报保存使用，不依赖 SVG feDisplacementMap 滤镜） =====
function tracePath(ctx: any, d: string) {
  const segs = parsePathCommands(d);
  ctx.beginPath();
  for (const seg of segs) {
    const cmd = seg.cmd;
    const n = seg.nums;
    if (cmd === "M" || cmd === "m") {
      ctx.moveTo(n[0], n[1]);
    } else if (cmd === "C" || cmd === "c") {
      for (let i = 0; i + 5 < n.length; i += 6) {
        ctx.bezierCurveTo(n[i], n[i + 1], n[i + 2], n[i + 3], n[i + 4], n[i + 5]);
      }
    } else if (cmd === "L" || cmd === "l") {
      for (let i = 0; i + 1 < n.length; i += 2) {
        ctx.lineTo(n[i], n[i + 1]);
      }
    } else if (cmd === "H" || cmd === "h") {
      for (const v of n) ctx.lineTo(v, 0);
    } else if (cmd === "V" || cmd === "v") {
      for (const v of n) ctx.lineTo(0, v);
    }
  }
}

export function drawCatToCanvas(
  ctx: any,
  genome: CatGenome,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const src = SPLIT_CATS[genome.srcIdx % SPLIT_CATS.length];
  const scheme = ALL_SCHEMES[genome.schemeIdx % ALL_SCHEMES.length];
  const vb = src.viewBox.split(" ").map(Number);
  const [vbx, vby, vbw, vbh] = vb;

  const seedSrc =
    genome.srcIdx * 100 +
    genome.morphIdx * 10 +
    Math.round(genome.strength * 10) +
    (genome.mirror ? 5000 : 0);
  const rand = seededRandom(seedSrc);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const scale = Math.min(w / vbw, h / vbh);
  const ox = x + (w - vbw * scale) / 2;
  const oy = y + (h - vbh * scale) / 2;

  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.translate(-vbx, -vby);

  if (genome.mirror) {
    ctx.translate(vbx + vbw / 2, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(vbx + vbw / 2), 0);
  }

  ctx.translate(vbx + vbw / 2, vby + vbh / 2);
  ctx.scale(genome.sx, genome.sy);
  ctx.translate(-(vbx + vbw / 2), -(vby + vbh / 2));

  for (const p of src.paths) {
    const color = colorFromPath(p.fill, scheme.colors);
    const d = morphPath(p.d, genome.strength, rand);
    tracePath(ctx, d);
    ctx.fillStyle = color;
    ctx.fill();
  }

  ctx.restore();
}