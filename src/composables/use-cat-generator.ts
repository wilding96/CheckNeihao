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
import {
  applyPetAction,
  buildDesktopPetSvg,
  drawDesktopPetToCanvas,
  petVisualFromGenome,
  type PetAction,
  type PetVisual,
} from "@/data/desktop-pets";
import { GENEPOOL, type CatGenome } from "@/data/cat-genepool";
import { SPLIT_CATS } from "@/data/split-cats";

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

// 只使用主体轮廓完整的素材。历史拆分结果中有几组只包含尾巴、眼睛或毛簇，
// 不能作为整猫骨架参与随机生成。
export const COMPLETE_CAT_SOURCE_INDICES = [
  0, 1, 2, 5, 7, 8, 10, 11, 15, 16, 17, 18, 20, 21, 22,
] as const;

export const MORPH_PRESETS: MorphPreset[] = [
  { name: "微扭", freq: "0.015", scale: "6",  octaves: "3" },
  { name: "荡漾", freq: "0.025", scale: "8", octaves: "2" },
  { name: "软泥", freq: "0.035", scale: "9", octaves: "3" },
  { name: "胖头", freq: "0.012", scale: "10", octaves: "2" },
  { name: "波浪", freq: "0.018", scale: "10", octaves: "3" },
  { name: "懒散", freq: "0.008", scale: "12", octaves: "2" },
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function safeCatSourceIndex(index: number): number {
  const sourceCount = SPLIT_CATS.length;
  const normalized =
    ((Math.trunc(index) % sourceCount) + sourceCount) % sourceCount;
  if (
    (COMPLETE_CAT_SOURCE_INDICES as readonly number[]).includes(normalized)
  ) {
    return normalized;
  }
  return COMPLETE_CAT_SOURCE_INDICES[
    normalized % COMPLETE_CAT_SOURCE_INDICES.length
  ];
}

export function normalizeCatGenome(genome: CatGenome): CatGenome {
  return {
    ...genome,
    srcIdx: safeCatSourceIndex(genome.srcIdx),
    strength: clamp(genome.strength, 0.8, 5),
    sx: clamp(genome.sx, 0.82, 1.18),
    sy: clamp(genome.sy, 0.82, 1.18),
  };
}

// ===== 核心: 猫咪 SVG 生成 =====
export function buildCatSvg(genome: CatGenome): string {
  const safeGenome = normalizeCatGenome(genome);
  return buildDesktopPetSvg(petVisualFromGenome(safeGenome));
}

export function buildCatSvgForAction(genome: CatGenome, action: PetAction): string {
  return buildDesktopPetSvg(
    applyPetAction(petVisualFromGenome(normalizeCatGenome(genome)), action),
  );
}

// ===== 把 SVG 字符串转为 data URL（可在 <image :src> 中使用） =====
export function svgToDataUrl(svg: string): string {
  const encoded = encodeURIComponent(svg);
  return `data:image/svg+xml,${encoded}`;
}

// ===== 随机基因组生成 =====
export function randomGenome(forceShiny = false): CatGenome {
  return {
    srcIdx:
      COMPLETE_CAT_SOURCE_INDICES[
        Math.floor(Math.random() * COMPLETE_CAT_SOURCE_INDICES.length)
      ],
    morphIdx: Math.floor(Math.random() * MORPH_PRESETS.length),
    strength: 1.2 + Math.random() * 3.2,
    sx: 0.88 + Math.random() * 0.24,
    sy: 0.88 + Math.random() * 0.24,
    rot: (Math.random() - 0.5) * 10,
    mirror: Math.random() > 0.5,
    schemeIdx: rollSchemeIdx(forceShiny),
  };
}

function mutateGenome(g: CatGenome, forceShiny = false): CatGenome {
  return {
    srcIdx:
      Math.random() < 0.3
        ? COMPLETE_CAT_SOURCE_INDICES[
            Math.floor(Math.random() * COMPLETE_CAT_SOURCE_INDICES.length)
          ]
        : safeCatSourceIndex(g.srcIdx),
    morphIdx:
      Math.random() < 0.35 ? Math.floor(Math.random() * MORPH_PRESETS.length) : g.morphIdx,
    strength: clamp(g.strength * (0.75 + Math.random() * 0.45), 0.8, 5),
    sx: clamp(g.sx * (0.88 + Math.random() * 0.24), 0.82, 1.18),
    sy: clamp(g.sy * (0.88 + Math.random() * 0.24), 0.82, 1.18),
    rot: clamp(g.rot + (Math.random() - 0.5) * 6, -12, 12),
    mirror: Math.random() < 0.2 ? !g.mirror : g.mirror,
    schemeIdx: Math.random() < 0.5 ? rollSchemeIdx(forceShiny) : g.schemeIdx,
  };
}

export function breedGenome(pool: CatGenome[], forceShiny = false): { genome: CatGenome; fromPool: boolean } {
  if (pool.length > 0 && Math.random() < 0.6) {
    const parent = pool[Math.floor(Math.random() * pool.length)];
    return {
      genome: normalizeCatGenome(mutateGenome(parent, forceShiny)),
      fromPool: true,
    };
  }
  return {
    genome: normalizeCatGenome(randomGenome(forceShiny)),
    fromPool: false,
  };
}

// ===== Vue Composable =====
export function useCatGenerator(initialGenome?: CatGenome, forceShiny = false) {
  const pool = [...GENEPOOL];
  const g = normalizeCatGenome(
    initialGenome ||
      (pool.length > 0
        ? breedGenome(pool, forceShiny).genome
        : randomGenome(forceShiny)),
  );
  const genome = ref<CatGenome>(g);
  const pet = computed<PetVisual>(() => petVisualFromGenome(genome.value));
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

  return { svg, pet, genome, randomize, isShiny, rarity, title, setForceShiny };
}

// ===== 把宠物绘制到 2d canvas（供海报送存使用，不依赖 SVG 图片解码） =====
export function drawCatToCanvas(
  ctx: any,
  genome: CatGenome,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const safeGenome = normalizeCatGenome(genome);
  drawDesktopPetToCanvas(ctx, petVisualFromGenome(safeGenome), x, y, w, h);
}
