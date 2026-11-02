import type { CatGenome } from "./cat-genepool";

export type PetSpecies = "cat" | "pig" | "bear";
export type PetEyes =
  | "normal"
  | "wide"
  | "hearts"
  | "stars"
  | "x"
  | "happy"
  | "angry";
export type PetMouth =
  | "normal"
  | "smile"
  | "grumpy"
  | "tongue"
  | "shy"
  | "pursed";
export type PetAction =
  | "idle"
  | "heart"
  | "happy"
  | "spin"
  | "wave"
  | "shy"
  | "grumpy"
  | "sleep"
  | "mud_roll"
  | "back_scratch";

export interface PetVisual {
  species: PetSpecies;
  coat: string;
  eyes: PetEyes;
  mouth: PetMouth;
}

export interface PetActionDefinition {
  id: PetAction;
  label: string;
  eyes?: PetEyes;
  mouth?: PetMouth;
  duration: number;
  effect?: "hearts" | "stars" | "sparkles" | "anger" | "sleep" | "mud" | "scratch";
  species?: PetSpecies;
}

type PaintToken =
  | "body"
  | "bodyDark"
  | "belly"
  | "innerEar"
  | "nose"
  | "eye"
  | "eyeRim"
  | "eyeLine"
  | "whisker"
  | "blush"
  | "accent"
  | "snout"
  | string;

interface BaseShape {
  opacity?: number;
  stroke?: PaintToken;
  strokeWidth?: number;
}

interface EllipseShape extends BaseShape {
  kind: "ellipse";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill?: PaintToken;
}

interface CircleShape extends BaseShape {
  kind: "circle";
  cx: number;
  cy: number;
  r: number;
  fill?: PaintToken;
}

interface PathShape extends BaseShape {
  kind: "path";
  d: string;
  fill?: PaintToken;
  strokeLinecap?: "butt" | "round" | "square";
}

type PetShape = EllipseShape | CircleShape | PathShape;

const EYE_STYLES: PetEyes[] = [
  "normal",
  "wide",
  "hearts",
  "stars",
  "x",
  "happy",
  "angry",
];
const MOUTH_STYLES: PetMouth[] = [
  "normal",
  "smile",
  "grumpy",
  "tongue",
  "shy",
  "pursed",
];

const SPECIES_NAMES: Record<PetSpecies, string> = {
  cat: "猫",
  pig: "猪",
  bear: "熊",
};

const COAT_NAMES: Record<string, string> = {
  orange: "橘猫",
  calico: "三花",
  cow: "奶牛",
  tabby: "灰虎斑",
  tuxedo: "黑白",
  pink: "粉猪",
  cream: "奶白猪",
  brown: "棕熊",
  black: "黑熊",
  polar: "北极熊",
};

const RARE_COAT_NAMES = [
  "异色·虎斑",
  "异色·三花",
  "异色·缅因",
  "异色·美短",
  "异色·暹罗",
  "异色·奶牛",
  "异色·金吉拉",
  "异色·玳瑁",
];

const COATS_BY_SPECIES: Record<PetSpecies, string[]> = {
  cat: ["orange", "calico", "cow", "tabby", "tuxedo"],
  pig: ["pink", "cream"],
  bear: ["brown", "black", "polar"],
};

const BASE_PALETTES: Record<string, Record<string, string>> = {
  orange: {
    body: "#F7AC74",
    bodyDark: "#D9843F",
    belly: "#FFF3E2",
    innerEar: "#FFBFCA",
    nose: "#F2879C",
    eye: "#362413",
    whisker: "#6B4A32",
    blush: "#FFA4B6",
  },
  calico: {
    body: "#FFF3E2",
    bodyDark: "#4A4141",
    accent: "#F7A968",
    belly: "#FFFFFF",
    innerEar: "#FFBFCA",
    nose: "#F2879C",
    eye: "#362413",
    eyeRim: "#FFFFFF",
    whisker: "#7A6A5A",
    blush: "#FFA4B6",
  },
  cow: {
    body: "#FFFFFF",
    bodyDark: "#3A3434",
    belly: "#FFFFFF",
    innerEar: "#FFBFCA",
    nose: "#FF8FA8",
    eye: "#362413",
    eyeRim: "#FFFFFF",
    eyeLine: "#FFFFFF",
    whisker: "#7A6A5A",
    blush: "#FFA4B6",
  },
  tabby: {
    body: "#B5AB9E",
    bodyDark: "#6B6154",
    belly: "#E2DACE",
    innerEar: "#F0B4BC",
    nose: "#5A4C42",
    eye: "#241A12",
    whisker: "#FFFFFF",
    blush: "#FFA4B6",
  },
  tuxedo: {
    body: "#363030",
    bodyDark: "#121010",
    belly: "#FFFFFF",
    innerEar: "#FFBFCA",
    nose: "#FF8FA8",
    eye: "#362413",
    eyeRim: "#FFFFFF",
    eyeLine: "#FFEFD8",
    whisker: "#FFFFFF",
    blush: "#FFA4B6",
  },
  pink: {
    body: "#F9BFCA",
    bodyDark: "#D08FA0",
    belly: "#FFEAF1",
    innerEar: "#F0A2B0",
    snout: "#F0A8B8",
    nose: "#C9607A",
    eye: "#362413",
    whisker: "transparent",
    blush: "#FFA4B6",
  },
  cream: {
    body: "#FFE4CA",
    bodyDark: "#E0BC97",
    belly: "#FFF6E6",
    innerEar: "#FFCFA8",
    snout: "#EFC29E",
    nose: "#BA8368",
    eye: "#362413",
    whisker: "transparent",
    blush: "#FFA4B6",
  },
  brown: {
    body: "#B98357",
    bodyDark: "#7A522B",
    belly: "#E3BE94",
    innerEar: "#93613A",
    nose: "#241207",
    eye: "#241A12",
    whisker: "transparent",
    blush: "#EFA684",
  },
  black: {
    body: "#453332",
    bodyDark: "#241514",
    belly: "#6B5856",
    innerEar: "#362222",
    nose: "#0A0505",
    eye: "#241A12",
    eyeRim: "#FFF4E2",
    eyeLine: "#EFD9BE",
    whisker: "transparent",
    blush: "#C98D86",
  },
  polar: {
    body: "#F6F2EA",
    bodyDark: "#CFC7B7",
    belly: "#FFFFFF",
    innerEar: "#EADFCB",
    nose: "#241207",
    eye: "#362413",
    whisker: "transparent",
    blush: "#FFD3D6",
  },
};

const RARE_CAT_PALETTES: Record<string, string>[] = [
  {
    body: "#FFF0D0",
    bodyDark: "#8B5E20",
    accent: "#D49030",
    belly: "#E8B860",
    nose: "#FFF8E8",
    eye: "#3A2008",
    whisker: "#C88028",
    blush: "#EAB8AA",
  },
  {
    body: "#FFFFFF",
    bodyDark: "#1A1A1A",
    accent: "#D49030",
    belly: "#F5E0C0",
    nose: "#FFF8F0",
    eye: "#2A2A2A",
    whisker: "#C06020",
    blush: "#F0B693",
  },
  {
    body: "#F5E6C8",
    bodyDark: "#5C3A1E",
    accent: "#A0693D",
    belly: "#E8CBA0",
    nose: "#F0E0C8",
    eye: "#2A1508",
    whisker: "#C8914A",
    blush: "#E8A060",
  },
  {
    body: "#F0F0F0",
    bodyDark: "#4A4A4A",
    accent: "#A8A8A0",
    belly: "#D0D0C8",
    nose: "#E8E8E0",
    eye: "#1A1A1A",
    whisker: "#B8B0A0",
    blush: "#EAB8AA",
  },
  {
    body: "#F5E8D0",
    bodyDark: "#4A3020",
    accent: "#C8B8A0",
    belly: "#F0E0D0",
    nose: "#FAF0E0",
    eye: "#1A0A05",
    whisker: "#8B6548",
    blush: "#F0B693",
  },
  {
    body: "#FFFFFF",
    bodyDark: "#1A1A1A",
    accent: "#3A3A3A",
    belly: "#F0F0E8",
    nose: "#F8F8F8",
    eye: "#0A0A0A",
    whisker: "#606060",
    blush: "#FFD3D6",
  },
  {
    body: "#FFF8F0",
    bodyDark: "#8B7858",
    accent: "#C8B898",
    belly: "#EDE0D0",
    nose: "#F8F0E8",
    eye: "#2A2018",
    whisker: "#B8A080",
    blush: "#F0B693",
  },
  {
    body: "#F0D0B0",
    bodyDark: "#4A2010",
    accent: "#C08040",
    belly: "#E8C8A8",
    nose: "#F8E8D8",
    eye: "#1A0800",
    whisker: "#A06030",
    blush: "#E8A060",
  },
];

export const PET_ACTIONS: PetActionDefinition[] = [
  { id: "idle", label: "待机", duration: 0 },
  { id: "heart", label: "比心", eyes: "hearts", mouth: "smile", duration: 1400, effect: "hearts" },
  { id: "happy", label: "开心跳", eyes: "stars", mouth: "smile", duration: 1200, effect: "stars" },
  { id: "spin", label: "转圈", eyes: "stars", mouth: "smile", duration: 1100, effect: "stars" },
  { id: "wave", label: "打招呼", eyes: "happy", mouth: "smile", duration: 1400, effect: "sparkles" },
  { id: "shy", label: "害羞", eyes: "happy", mouth: "shy", duration: 1500, effect: "hearts" },
  { id: "grumpy", label: "生气", eyes: "angry", mouth: "grumpy", duration: 1100, effect: "anger" },
  { id: "sleep", label: "睡觉", eyes: "happy", mouth: "normal", duration: 2400, effect: "sleep" },
  { id: "mud_roll", label: "泥坑打滚", eyes: "happy", mouth: "smile", duration: 1700, effect: "mud", species: "pig" },
  { id: "back_scratch", label: "蹭背", eyes: "happy", mouth: "smile", duration: 1550, effect: "scratch", species: "bear" },
];

function mod(value: number, size: number): number {
  return ((Math.trunc(value) % size) + size) % size;
}

function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function petVisualFromGenome(genome: CatGenome): PetVisual {
  const srcIdx = finite(genome.srcIdx);
  const morphIdx = finite(genome.morphIdx);
  const schemeIdx = finite(genome.schemeIdx);
  const strength = finite(genome.strength, 1);
  const seed = Math.abs(
    srcIdx * 37 +
      morphIdx * 53 +
      Math.round(strength * 10) * 17 +
      schemeIdx * 29 +
      (genome.mirror ? 11 : 0),
  );
  const isRareCat = schemeIdx >= 6;
  const speciesRoll = isRareCat ? 0 : seed % 10;
  const species: PetSpecies =
    speciesRoll < 6 ? "cat" : speciesRoll < 8 ? "pig" : "bear";
  const rareIndex = isRareCat ? mod(schemeIdx - 6, RARE_CAT_PALETTES.length) : 0;
  const coats = COATS_BY_SPECIES[species];
  const coatSeed = Math.abs(
    srcIdx * 7 + morphIdx * 11 + schemeIdx * 13 + Math.round(strength * 3),
  );
  const coat = isRareCat
    ? `rare-cat-${rareIndex}`
    : coats[coatSeed % coats.length];

  return {
    species,
    coat,
    eyes: EYE_STYLES[(seed + morphIdx * 3) % EYE_STYLES.length],
    mouth: MOUTH_STYLES[(seed + srcIdx * 2 + schemeIdx) % MOUTH_STYLES.length],
  };
}

export function randomPetVisual(species?: PetSpecies): PetVisual {
  const speciesPool: PetSpecies[] = ["cat", "pig", "bear"];
  const selectedSpecies =
    species ?? speciesPool[Math.floor(Math.random() * speciesPool.length)];
  const coats = COATS_BY_SPECIES[selectedSpecies];
  return {
    species: selectedSpecies,
    coat: coats[Math.floor(Math.random() * coats.length)],
    eyes: EYE_STYLES[Math.floor(Math.random() * EYE_STYLES.length)],
    mouth: MOUTH_STYLES[Math.floor(Math.random() * MOUTH_STYLES.length)],
  };
}

export function applyPetAction(visual: PetVisual, action: PetAction): PetVisual {
  const definition = PET_ACTIONS.find((item) => item.id === action);
  if (!definition || (definition.species && definition.species !== visual.species)) {
    return visual;
  }
  return {
    ...visual,
    eyes: definition.eyes ?? visual.eyes,
    mouth: definition.mouth ?? visual.mouth,
  };
}

export function getPetAction(action: PetAction): PetActionDefinition {
  return PET_ACTIONS.find((item) => item.id === action) ?? PET_ACTIONS[0];
}

export function getPetActions(species: PetSpecies): PetActionDefinition[] {
  return PET_ACTIONS.filter((item) => !item.species || item.species === species);
}

export function getPetSpeciesName(species: PetSpecies): string {
  return SPECIES_NAMES[species];
}

export function getPetCoatName(coat: string): string {
  if (coat.startsWith("rare-cat-")) {
    return RARE_COAT_NAMES[mod(Number(coat.slice("rare-cat-".length)), RARE_COAT_NAMES.length)];
  }
  return COAT_NAMES[coat] ?? coat;
}

export function getPetPalette(visual: PetVisual): Record<string, string> {
  if (visual.coat.startsWith("rare-cat-")) {
    return RARE_CAT_PALETTES[mod(Number(visual.coat.slice("rare-cat-".length)), RARE_CAT_PALETTES.length)];
  }
  return BASE_PALETTES[visual.coat] ?? BASE_PALETTES.orange;
}

function resolvePaint(paint: PaintToken | undefined, palette: Record<string, string>): string {
  if (!paint) return "none";
  if (palette[paint]) return palette[paint];
  if (paint === "eyeRim") return "none";
  if (paint === "eyeLine") return palette.eye ?? "#362413";
  if (paint === "accent") return palette.bodyDark ?? palette.body ?? "#D9843F";
  if (paint === "snout") return palette.nose ?? "#E89DAE";
  return paint;
}

function shapeToSvg(shape: PetShape, palette: Record<string, string>): string {
  const fill = resolvePaint(shape.fill, palette);
  const stroke = shape.stroke ? resolvePaint(shape.stroke, palette) : "none";
  const common = [
    `fill="${fill}"`,
    `stroke="${stroke}"`,
    shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : "",
    shape.kind === "path" && shape.strokeLinecap
      ? `stroke-linecap="${shape.strokeLinecap}"`
      : "",
    shape.opacity !== undefined ? `opacity="${shape.opacity}"` : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (shape.kind === "ellipse") {
    return `<ellipse cx="${shape.cx}" cy="${shape.cy}" rx="${shape.rx}" ry="${shape.ry}" ${common}/>`;
  }
  if (shape.kind === "circle") {
    return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}" ${common}/>`;
  }
  return `<path d="${shape.d}" ${common}/>`;
}

function eyeShapes(style: PetEyes, centerX: number): PetShape[] {
  if (style === "normal") {
    return [
      { kind: "ellipse", cx: centerX, cy: 62, rx: 7.3, ry: 9.4, fill: "eyeRim" },
      { kind: "ellipse", cx: centerX, cy: 62, rx: 6.2, ry: 8.3, fill: "eye" },
      { kind: "ellipse", cx: centerX + 2, cy: 59.4, rx: 2.3, ry: 2.8, fill: "#FFFFFF" },
      { kind: "circle", cx: centerX - 2, cy: 64.2, r: 1.05, fill: "#FFFFFF", opacity: 0.85 },
      { kind: "ellipse", cx: centerX, cy: 67.6, rx: 3, ry: 1.1, fill: "#FFFFFF", opacity: 0.3 },
    ];
  }
  if (style === "wide") {
    return [
      { kind: "ellipse", cx: centerX, cy: 62, rx: 8.3, ry: 10.5, fill: "eyeRim" },
      { kind: "ellipse", cx: centerX, cy: 62, rx: 7.2, ry: 9.4, fill: "eye" },
      { kind: "ellipse", cx: centerX + 2.2, cy: 58.8, rx: 2.7, ry: 3.3, fill: "#FFFFFF" },
      { kind: "circle", cx: centerX - 2.4, cy: 64.6, r: 1.3, fill: "#FFFFFF", opacity: 0.85 },
      { kind: "ellipse", cx: centerX, cy: 68.2, rx: 3.4, ry: 1.2, fill: "#FFFFFF", opacity: 0.32 },
    ];
  }
  if (style === "hearts") {
    const x = centerX;
    return [
      {
        kind: "path",
        d: `M ${x} 58.5 C ${x - 2.4} 56, ${x - 5.5} 56.5, ${x - 5.5} 59.8 C ${x - 5.5} 63.5, ${x} 68, ${x} 68 C ${x} 68, ${x + 5.5} 63.5, ${x + 5.5} 59.8 C ${x + 5.5} 56.5, ${x + 2.4} 56, ${x} 58.5 Z`,
        fill: "#E54F6B",
      },
      { kind: "ellipse", cx: x - 2, cy: 60, rx: 1.1, ry: 1.3, fill: "#FFFFFF", opacity: 0.7 },
    ];
  }
  if (style === "stars") {
    const x = centerX;
    return [
      {
        kind: "path",
        d: `M ${x} 55 L ${x + 1.2} 60.4 L ${x + 6.6} 61.4 L ${x + 1.2} 62.6 L ${x} 68.4 L ${x - 1.2} 62.6 L ${x - 6.6} 61.4 L ${x - 1.2} 60.4 Z`,
        fill: "#FFD23B",
        stroke: "#B47A30",
        strokeWidth: 0.4,
      },
      { kind: "circle", cx: x, cy: 62, r: 0.7, fill: "#FFFFFF" },
    ];
  }
  if (style === "x") {
    return [
      {
        kind: "path",
        d: `M ${centerX - 4} 58 L ${centerX + 4} 66`,
        stroke: "eyeLine",
        strokeWidth: 2,
        strokeLinecap: "round",
      },
      {
        kind: "path",
        d: `M ${centerX + 4} 58 L ${centerX - 4} 66`,
        stroke: "eyeLine",
        strokeWidth: 2,
        strokeLinecap: "round",
      },
    ];
  }
  if (style === "happy") {
    return [
      {
        kind: "path",
        d: `M ${centerX - 5.5} 64 Q ${centerX} 57, ${centerX + 5.5} 64`,
        stroke: "eyeLine",
        strokeWidth: 2.4,
        strokeLinecap: "round",
      },
    ];
  }
  return [
    { kind: "ellipse", cx: centerX, cy: 63, rx: 6.2, ry: 7.8, fill: "eyeRim" },
    { kind: "ellipse", cx: centerX, cy: 63, rx: 5.2, ry: 6.8, fill: "eye" },
    { kind: "ellipse", cx: centerX + 1.6, cy: 61, rx: 1.5, ry: 1.8, fill: "#FFFFFF" },
    {
      kind: "path",
      d:
        centerX < 60
          ? "M 41 56 L 53.5 60"
          : "M 79 56 L 66.5 60",
      stroke: "eyeLine",
      strokeWidth: 2,
      strokeLinecap: "round",
    },
  ];
}

function mouthShapes(style: PetMouth): PetShape[] {
  if (style === "smile") {
    return [{ kind: "path", d: "M 53 74 Q 60 81.5, 67 74", stroke: "bodyDark", strokeWidth: 1.4, strokeLinecap: "round" }];
  }
  if (style === "grumpy") {
    return [{ kind: "path", d: "M 54 78 Q 60 73, 66 78", stroke: "bodyDark", strokeWidth: 1.4, strokeLinecap: "round" }];
  }
  if (style === "tongue") {
    return [
      { kind: "path", d: "M 55 74 Q 60 77.5, 65 74", stroke: "bodyDark", strokeWidth: 1.2, strokeLinecap: "round" },
      { kind: "path", d: "M 58 76.5 Q 60 81.5, 62 76.5 Z", fill: "#F28BA0" },
    ];
  }
  if (style === "shy") {
    return [{ kind: "path", d: "M 56 76 Q 58.5 73.8, 60 76 Q 61.5 78.2, 64 76", stroke: "bodyDark", strokeWidth: 1.3, strokeLinecap: "round" }];
  }
  if (style === "pursed") {
    return [{ kind: "ellipse", cx: 60, cy: 76, rx: 2.2, ry: 1.7, stroke: "bodyDark", strokeWidth: 1.2 }];
  }
  return [{ kind: "path", d: "M 56 75 Q 60 72.5, 64 75", stroke: "bodyDark", strokeWidth: 1.3, strokeLinecap: "round" }];
}

export function getPetShapes(visual: PetVisual): PetShape[] {
  const shapes: PetShape[] = [
    { kind: "ellipse", cx: 60, cy: 103, rx: 38, ry: 3.4, fill: "rgba(0,0,0,0.13)" },
  ];

  if (visual.species === "cat") {
    shapes.push(
      {
        kind: "path",
        d: "M 24 82 Q 8 80, 8 66 Q 10 56, 22 58",
        stroke: "body",
        strokeWidth: 13,
        strokeLinecap: "round",
      },
      { kind: "circle", cx: 9, cy: 66, r: 5.6, fill: "belly", opacity: 0.85 },
    );
  }

  shapes.push(
    {
      kind: "path",
      d: "M 20 59 Q 13 61, 18 64.5 Q 12 67, 18 70 Q 14 73.5, 20 74.5 L 23 59 Z",
      fill: "body",
    },
    {
      kind: "path",
      d: "M 100 59 Q 107 61, 102 64.5 Q 108 67, 102 70 Q 106 73.5, 100 74.5 L 97 59 Z",
      fill: "body",
    },
    { kind: "ellipse", cx: 60, cy: 68, rx: 42, ry: 34, fill: "body" },
    {
      kind: "path",
      d: "M 56 35.5 Q 55 30.5, 51.5 29",
      stroke: "bodyDark",
      strokeWidth: 1.6,
      strokeLinecap: "round",
      opacity: 0.5,
    },
    {
      kind: "path",
      d: "M 60 34.8 Q 60 29, 58.5 26.5",
      stroke: "bodyDark",
      strokeWidth: 1.6,
      strokeLinecap: "round",
      opacity: 0.5,
    },
    {
      kind: "path",
      d: "M 64 35.5 Q 65.5 30.5, 68 29.5",
      stroke: "bodyDark",
      strokeWidth: 1.6,
      strokeLinecap: "round",
      opacity: 0.5,
    },
  );

  if (visual.species === "cat") {
    if (visual.coat === "orange" || visual.coat === "tabby") {
      shapes.push(
        { kind: "path", d: "M 38 50 Q 44 46, 50 50", stroke: "bodyDark", strokeWidth: 3, strokeLinecap: "round", opacity: 0.42 },
        { kind: "path", d: "M 54 46 Q 60 42, 66 46", stroke: "bodyDark", strokeWidth: 3, strokeLinecap: "round", opacity: 0.42 },
        { kind: "path", d: "M 70 50 Q 76 46, 82 50", stroke: "bodyDark", strokeWidth: 3, strokeLinecap: "round", opacity: 0.42 },
        { kind: "path", d: "M 32 70 Q 26 68, 24 76", stroke: "bodyDark", strokeWidth: 3, strokeLinecap: "round", opacity: 0.5 },
        { kind: "path", d: "M 88 70 Q 94 68, 96 76", stroke: "bodyDark", strokeWidth: 3, strokeLinecap: "round", opacity: 0.5 },
      );
    }
    if (visual.coat === "calico" || visual.coat.startsWith("rare-cat-")) {
      shapes.push(
        {
          kind: "path",
          d: "M 32 56 Q 26 64, 32 76 Q 44 78, 48 66 Q 46 52, 32 56 Z",
          fill: "accent",
        },
        {
          kind: "path",
          d: "M 84 46 Q 97 46, 100 57 Q 97 67, 86 63 Q 80 54, 84 46 Z",
          fill: "bodyDark",
        },
        { kind: "ellipse", cx: 58, cy: 86, rx: 5, ry: 3, fill: "accent" },
      );
    }
    if (visual.coat === "cow") {
      shapes.push(
        {
          kind: "path",
          d: "M 28 56 Q 22 64, 28 80 Q 46 82, 52 66 Q 50 52, 28 56 Z",
          fill: "bodyDark",
        },
        {
          kind: "path",
          d: "M 72 50 Q 92 52, 94 68 Q 86 84, 70 78 Q 60 64, 72 50 Z",
          fill: "bodyDark",
        },
      );
    }
    if (visual.coat === "tuxedo") {
      shapes.push(
        { kind: "ellipse", cx: 60, cy: 84, rx: 30, ry: 12, fill: "belly" },
        { kind: "ellipse", cx: 42, cy: 98, rx: 9, ry: 5, fill: "belly" },
        { kind: "ellipse", cx: 82, cy: 98, rx: 9, ry: 5, fill: "belly" },
      );
    }
    shapes.push(
      {
        kind: "path",
        d: "M 30 40 Q 28 30, 40 30 Q 50 34, 48 42 Q 40 44, 30 40 Z",
        fill: "body",
      },
      {
        kind: "path",
        d: "M 36 38 Q 36 33, 42 34 Q 45 38, 42 41 Q 38 41, 36 38 Z",
        fill: "innerEar",
        opacity: 0.85,
      },
      {
        kind: "path",
        d: "M 90 40 Q 92 30, 80 30 Q 70 34, 72 42 Q 80 44, 90 40 Z",
        fill: "body",
      },
      {
        kind: "path",
        d: "M 84 38 Q 84 33, 78 34 Q 75 38, 78 41 Q 82 41, 84 38 Z",
        fill: "innerEar",
        opacity: 0.85,
      },
    );
  }

  shapes.push(
    { kind: "ellipse", cx: 60, cy: 86, rx: 28, ry: 11, fill: "belly", opacity: 0.55 },
    ...eyeShapes(visual.eyes, 48),
    ...eyeShapes(visual.eyes, 72),
  );

  if (visual.species === "cat") {
    shapes.push(
      { kind: "path", d: "M 57 70 Q 60 67.8, 63 70 Q 61.5 73, 60 73 Q 58.5 73, 57 70 Z", fill: "nose" },
      ...mouthShapes(visual.mouth),
      { kind: "path", d: "M 32 69 L 10 66", stroke: "whisker", strokeWidth: 1.2, strokeLinecap: "round" },
      { kind: "path", d: "M 32 74 L 8 74", stroke: "whisker", strokeWidth: 1.2, strokeLinecap: "round" },
      { kind: "path", d: "M 33 79 L 12 82", stroke: "whisker", strokeWidth: 1.2, strokeLinecap: "round" },
      { kind: "path", d: "M 88 69 L 110 66", stroke: "whisker", strokeWidth: 1.2, strokeLinecap: "round" },
      { kind: "path", d: "M 88 74 L 112 74", stroke: "whisker", strokeWidth: 1.2, strokeLinecap: "round" },
      { kind: "path", d: "M 87 79 L 108 82", stroke: "whisker", strokeWidth: 1.2, strokeLinecap: "round" },
    );
  } else {
    shapes.push(...mouthShapes(visual.mouth));
  }

  shapes.push(
    { kind: "ellipse", cx: 32, cy: 72, rx: 6, ry: 3, fill: "blush", opacity: 0.6 },
    { kind: "ellipse", cx: 88, cy: 72, rx: 6, ry: 3, fill: "blush", opacity: 0.6 },
  );

  if (visual.species === "pig") {
    shapes.push(
      {
        kind: "path",
        d: "M 24 80 Q 16 78, 14 82 Q 14 86, 20 86 Q 24 84, 20 80",
        stroke: "bodyDark",
        strokeWidth: 3,
        strokeLinecap: "round",
      },
      {
        kind: "path",
        d: "M 32 38 Q 28 50, 42 50 Q 50 42, 44 30 Q 36 30, 32 38 Z",
        fill: "bodyDark",
      },
      {
        kind: "path",
        d: "M 36 40 Q 36 46, 41 45 Q 43 41, 39 37 Z",
        fill: "innerEar",
        opacity: 0.7,
      },
      {
        kind: "path",
        d: "M 88 38 Q 92 50, 78 50 Q 70 42, 76 30 Q 84 30, 88 38 Z",
        fill: "bodyDark",
      },
      {
        kind: "path",
        d: "M 84 40 Q 84 46, 79 45 Q 77 41, 81 37 Z",
        fill: "innerEar",
        opacity: 0.7,
      },
      { kind: "ellipse", cx: 60, cy: 74, rx: 10, ry: 5.5, fill: "snout" },
      { kind: "ellipse", cx: 55, cy: 74, rx: 1.3, ry: 1.8, fill: "#2D1A0A" },
      { kind: "ellipse", cx: 65, cy: 74, rx: 1.3, ry: 1.8, fill: "#2D1A0A" },
    );
  }

  if (visual.species === "bear") {
    shapes.push(
      { kind: "ellipse", cx: 22, cy: 78, rx: 6, ry: 5, fill: "body" },
      { kind: "circle", cx: 38, cy: 32, r: 9, fill: "body" },
      { kind: "circle", cx: 82, cy: 32, r: 9, fill: "body" },
      { kind: "circle", cx: 38, cy: 33, r: 4.5, fill: "innerEar" },
      { kind: "circle", cx: 82, cy: 33, r: 4.5, fill: "innerEar" },
      { kind: "ellipse", cx: 60, cy: 69, rx: 5.5, ry: 4, fill: "#1A1A1A" },
      { kind: "ellipse", cx: 58, cy: 67, rx: 1.5, ry: 1, fill: "#FFFFFF", opacity: 0.55 },
    );
  }

  return shapes;
}

export function buildDesktopPetSvg(visual: PetVisual): string {
  const palette = getPetPalette(visual);
  const shapes = getPetShapes(visual).map((shape) => shapeToSvg(shape, palette)).join("");
  const label = `${getPetSpeciesName(visual.species)} · ${getPetCoatName(visual.coat)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110" width="480" height="440" preserveAspectRatio="xMidYMax meet"><title>${label}</title>${shapes}</svg>`;
}

function drawPath(ctx: any, path: string): void {
  const parts = path.match(/[MLCQZmlcqz]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi) ?? [];
  let index = 0;
  let command = "";
  let currentX = 0;
  let currentY = 0;
  ctx.beginPath();

  while (index < parts.length) {
    const token = parts[index];
    if (/^[MLCQZmlcqz]$/.test(token)) {
      command = token;
      index += 1;
    }

    if (command === "M" || command === "m") {
      const x = Number(parts[index++]);
      const y = Number(parts[index++]);
      currentX = command === "m" ? currentX + x : x;
      currentY = command === "m" ? currentY + y : y;
      ctx.moveTo(currentX, currentY);
      command = command === "m" ? "l" : "L";
    } else if (command === "L" || command === "l") {
      const x = Number(parts[index++]);
      const y = Number(parts[index++]);
      currentX = command === "l" ? currentX + x : x;
      currentY = command === "l" ? currentY + y : y;
      ctx.lineTo(currentX, currentY);
    } else if (command === "C" || command === "c") {
      const x1 = Number(parts[index++]);
      const y1 = Number(parts[index++]);
      const x2 = Number(parts[index++]);
      const y2 = Number(parts[index++]);
      const x = Number(parts[index++]);
      const y = Number(parts[index++]);
      const ox = command === "c" ? currentX : 0;
      const oy = command === "c" ? currentY : 0;
      ctx.bezierCurveTo(x1 + ox, y1 + oy, x2 + ox, y2 + oy, x + ox, y + oy);
      currentX = x + ox;
      currentY = y + oy;
    } else if (command === "Q" || command === "q") {
      const x1 = Number(parts[index++]);
      const y1 = Number(parts[index++]);
      const x = Number(parts[index++]);
      const y = Number(parts[index++]);
      const ox = command === "q" ? currentX : 0;
      const oy = command === "q" ? currentY : 0;
      ctx.quadraticCurveTo(x1 + ox, y1 + oy, x + ox, y + oy);
      currentX = x + ox;
      currentY = y + oy;
    } else if (command === "Z" || command === "z") {
      ctx.closePath();
      command = "";
    } else {
      index += 1;
    }
  }
}

function drawShape(ctx: any, shape: PetShape, palette: Record<string, string>): void {
  const fill = resolvePaint(shape.fill, palette);
  const stroke = shape.stroke ? resolvePaint(shape.stroke, palette) : "none";
  ctx.save();
  ctx.globalAlpha = shape.opacity ?? 1;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = shape.strokeWidth ?? 1;
  if (shape.kind === "path" && shape.strokeLinecap) ctx.lineCap = shape.strokeLinecap;

  if (shape.kind === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(shape.cx, shape.cy, shape.rx, shape.ry, 0, 0, Math.PI * 2);
  } else if (shape.kind === "circle") {
    ctx.beginPath();
    ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
  } else {
    drawPath(ctx, shape.d);
  }

  if (fill !== "none") ctx.fill();
  if (stroke !== "none") ctx.stroke();
  ctx.restore();
}

export function drawDesktopPetToCanvas(
  ctx: any,
  visual: PetVisual,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const palette = getPetPalette(visual);
  const scale = Math.min(w / 120, h / 110);
  const offsetX = x + (w - 120 * scale) / 2;
  const offsetY = y + (h - 110 * scale) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  getPetShapes(visual).forEach((shape) => drawShape(ctx, shape, palette));
  ctx.restore();
}
