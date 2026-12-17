/**
 * use-question-generator — 每日一题生成器
 *
 * 题库统一在 @/data/questions（场景题 + 每日专属题），这里只负责：
 *  1. 按日期确定性选题（同一天同一题，可回溯）
 *  2. 填充题目 tpl 模板中的 {占位符}（词位变体）
 *  3. 打卡记录 / 连续天数 / 判词
 *
 * 入口: getDailyQuestion() → GeneratedQuestion
 */

import { dailyPool, getPersonaByBand, type Question, type SceneId } from "@/data/questions";

// ===== 词位变体池 =====

const characterPool: Record<string, string[]> = {
  boss: ["领导", "老板", "主管", "部门老大"],
  colleague: ["同事", "同组人", "搭子", "隔壁工位的"],
  teacher: ["导师", "老师", "教授"],
  classmate: ["同学", "室友", "同门"],
  parent: ["你妈", "你爸", "家长", "亲妈"],
  relative: ["亲戚", "三舅", "二姨", "姑妈"],
  friend: ["朋友", "闺蜜", "哥儿们", "老朋友"],
  partner: ["对象", "另一半", "伴侣", "TA"],
  ex: ["前任", "TA 前任", "EX"],
  stranger: ["陌生人", "网友", "不熟的人"],
  self: ["自己", "脑子", "潜意识"],
};

const placePool: Record<string, string[]> = {
  workplace: ["工位旁", "身后", "旁边", "对面", "办公室门口"],
  home: ["客厅", "沙发上", "饭桌上", "卧室里"],
  public: ["路上", "地铁里", "咖啡店", "食堂"],
  school: ["图书馆", "教室", "实验室", "研讨室"],
  online: ["群里", "朋友圈", "对话框里", "消息列表"],
};

/** 题目模板中出现的 {key} → 词位池 */
const slotFillers: Record<string, string[]> = {
  boss: characterPool.boss,
  colleague: characterPool.colleague,
  teacher: characterPool.teacher,
  classmate: characterPool.classmate,
  parent: characterPool.parent,
  relative: characterPool.relative,
  friend: characterPool.friend,
  partner: characterPool.partner,
  ex: characterPool.ex,
  stranger: characterPool.stranger,
  self: characterPool.self,
  workplace: placePool.workplace,
  home: placePool.home,
  public: placePool.public,
  school: placePool.school,
  online: placePool.online,
  salary_or_success: ["月入五万的副业", "同学已经买房了", "00后年薪百万", "同龄人财富自由了"],
};

/**
 * 填充模板: 替换 {key} 为对应词位池中的随机值
 */
function fillTemplate(
  tpl: string,
  picks: Record<string, string>,
): string {
  return tpl.replace(/\{(\w+)\}/g, (_, key) => picks[key] ?? `{${key}}`);
}

/**
 * 简单确定性随机（基于日期 + 题目索引）
 * 同一天 = 相同种子 = 相同结果
 */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

// ===== 轮换选题引擎（洗牌袋 + 场景均衡） =====

/** 场景轮换固定序列（day % 5 决定当天场景：任意连续 5 天覆盖全部场景） */
const SCENE_ORDER: SceneId[] = ["family", "work", "love", "study", "life"];

/** 固定纪元：题号轮换的起点（保证任何日期都可回溯计算） */
const ROTATION_EPOCH_MS = Date.UTC(2025, 0, 1);

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** 本地日期距轮换纪元的天数（按自然日对齐，忽略时分秒） */
function daysSinceEpoch(date: Date): number {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((d.getTime() - ROTATION_EPOCH_MS) / 86400000);
}

/** 字符串哈希（0..0x7fffffff） */
function hashStr(s: string): number {
  let seed = 0;
  for (let i = 0; i < s.length; i++) {
    seed = (seed * 31 + s.charCodeAt(i)) & 0x7fffffff;
  }
  return seed;
}

/** 确定性 Fisher-Yates 洗牌 */
function seededShuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 按场景分组的题池（洗牌袋的原料） */
const poolByScene = (() => {
  const map: Partial<Record<SceneId, Question[]>> = {};
  for (const q of dailyPool) {
    (map[q.sceneId] ??= []).push(q);
  }
  return map;
})();

/** 判断题目在指定日期是否处于季节区间内（无 season 字段 = 全年可用） */
function inSeason(q: Question, date: Date): boolean {
  if (!q.season) return true;
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const md = `${mm}-${dd}`;
  const { start, end } = q.season;
  if (start <= end) return md >= start && md <= end;
  // 跨年区间（如 12-20 ~ 01-05）
  return md >= start || md <= end;
}

/**
 * 轮换选题（纯函数：同一天永远同一题，可回溯）。
 *  1. 场景维度：固定序列轮换（day % 5）→ 任意连续 5 天恰好覆盖 5 个场景
 *  2. 题目维度：每个场景内部按「洗牌袋」循环（每 5 天推进一次）→ 该场景题池耗尽前不重复
 */
function pickBaseQuestion(date: Date): Question {
  const day = daysSinceEpoch(date);

  // 固定序列轮换：今天轮到哪个场景（负日期安全取模）
  const sceneIdx =
    ((day % SCENE_ORDER.length) + SCENE_ORDER.length) % SCENE_ORDER.length;
  const sceneId = SCENE_ORDER[sceneIdx];
  const rawPool = poolByScene[sceneId] ?? dailyPool;
  if (rawPool.length === 0) {
    throw new Error(`场景 ${sceneId} 题库为空，请检查 @/data/questions`);
  }
  // 季节过滤：只保留当天处于季节区间的题；过滤后为空则回落全量池
  const seasonPool = rawPool.filter((q) => inSeason(q, date));
  const scenePool = seasonPool.length > 0 ? seasonPool : rawPool;

  // 该场景的洗牌袋：每 n 次使用为一「轮」，轮内按同一份洗牌顺序依次取 → 轮内不重复
  const cycle = Math.floor(day / SCENE_ORDER.length);
  const n = scenePool.length;
  const round = Math.floor(cycle / n);
  const pos = ((cycle % n) + n) % n;
  const order = seededShuffle(
    scenePool,
    seededRandom(hashStr(`round-${sceneId}-${round}`)),
  );
  // 轮界去重：避免「上一轮最后一题 = 下一轮第一题」导致仅隔 5 天重现。
  // 上一轮实际使用的是 5 天前的季节池（季节可能已切换），按当天日期回溯计算
  if (round > 0) {
    const prevDate = new Date(date);
    prevDate.setDate(prevDate.getDate() - SCENE_ORDER.length);
    const prevSeasonPool = rawPool.filter((q) => inSeason(q, prevDate));
    const prevPool = prevSeasonPool.length > 0 ? prevSeasonPool : rawPool;
    const prevOrder = seededShuffle(
      prevPool,
      seededRandom(hashStr(`round-${sceneId}-${round - 1}`)),
    );
    if (order[0].id === prevOrder[prevOrder.length - 1].id) {
      [order[0], order[1]] = [order[1], order[0]];
    }
  }
  return order[pos];
}

export interface GeneratedOption {
  letter: string;
  label: string;
  score: number;
  feedback: string;
}

export interface GeneratedQuestion {
  id: string;
  title: string;
  aDiagnosis: string;
  sceneId: string;
  sceneShort: string;
  sceneName: string;
  options: GeneratedOption[];
}

export interface DailyRecord {
  date: string;
  questionId: string;
  optionIndex: number;
  score: number;
  answered: boolean;
}

/**
 * 获取今日题目
 * 使用当前日期作为种子，每天同一题
 * 第二次调用不会重新生成
 */
let cached: GeneratedQuestion | null = null;
let cachedDateKey = "";

export function getDailyQuestion(): GeneratedQuestion {
  // 校验日期：跨午夜后缓存失效（App 不重启也能拿到当天新题）
  const dateKey = toDateKey(new Date());
  if (cached && cachedDateKey === dateKey) return cached;
  const q = generateForDate(new Date());
  cached = q;
  cachedDateKey = dateKey;
  return q;
}

/**
 * 清除今日缓存（主要用于开发/测试）
 */
export function clearDailyCache() {
  cached = null;
  cachedDateKey = "";
}

/**
 * 为指定日期生成题目（用于查看过往记录）
 */
export function getQuestionForDate(date: Date): GeneratedQuestion {
  return generateForDate(date);
}

/** 收集题目会用到的所有占位符 key（含 tpl 模板） */
function collectSlotKeys(question: Question): string[] {
  const parts: string[] = [question.title, question.aDiagnosis];
  for (const o of question.options) {
    parts.push(o.label, o.feedback);
  }
  if (question.tpl) {
    if (question.tpl.title) parts.push(question.tpl.title);
    if (question.tpl.aDiagnosis) parts.push(question.tpl.aDiagnosis);
    if (question.tpl.optionLabels) parts.push(...question.tpl.optionLabels);
  }
  const keys = new Set<string>();
  for (const p of parts) {
    for (const m of p.match(/\{(\w+)\}/g) ?? []) {
      keys.add(m.slice(1, -1));
    }
  }
  return [...keys];
}

function generateForDate(date: Date): GeneratedQuestion {
  const dateKey = toDateKey(date);

  // 占位符填充用的确定性随机流（按日期生成）
  const rand = seededRandom(hashStr(dateKey));

  // 轮换选题：场景均衡 + 洗牌袋防重复（纯函数，同一天永远同一题）
  const base = pickBaseQuestion(date);

  // 为每个槽位生成确定性随机选择
  const picks: Record<string, string> = {};
  for (const key of collectSlotKeys(base)) {
    const filler = slotFillers[key];
    if (filler && filler.length > 0) {
      const subSeed = Math.floor(rand() * 100000);
      const subRand = seededRandom(subSeed + hashStr(dateKey));
      const idx = Math.floor(subRand() * filler.length);
      picks[key] = filler[idx];
    } else {
      picks[key] = `{${key}}`; // fallback: 保留原文
    }
  }

  // 填充：优先用每日模板（tpl），缺省回落正文
  const fill = (s: string) => fillTemplate(s, picks);
  const tplTitle = base.tpl?.title ?? base.title;
  const tplDiagnosis = base.tpl?.aDiagnosis ?? base.aDiagnosis;
  const tplLabels = base.tpl?.optionLabels ?? base.options.map((o) => o.label);

  return {
    id: `daily-${dateKey}`,
    title: fill(tplTitle),
    aDiagnosis: fill(tplDiagnosis),
    sceneId: base.sceneId,
    sceneShort: base.sceneShort,
    sceneName: base.sceneName,
    options: [
      ...base.options.map((o, i) => ({
        letter: o.letter,
        label: fill(tplLabels[i] ?? o.label),
        score: o.score,
        feedback: fill(o.feedback),
      })),
      { letter: "D", label: base.dLabel ?? "以上都不符合", score: 0, feedback: "" },
    ],
  };
}

/**
 * 获取每日判词（选项A返回题目诊断语，其余按分数档位返回人格判词）
 * 判词统一来自 questions.ts 的 personas（单一数据源）
 */
export function getDailyVerdict(question: GeneratedQuestion, optionIndex: number): string {
  if (optionIndex === 0) {
    return question.aDiagnosis;
  }
  const score = question.options[optionIndex]?.score ?? 14;
  const band = score >= 25 ? "high" : score >= 12 ? "mid" : "low";
  return getPersonaByBand(question.sceneId, band).title;
}

/**
 * 检查今天是否已经答过
 */
export function hasAnsweredToday(): boolean {
  const today = new Date().toDateString();
  const records = getDailyRecords();
  return records.some((r) => r.date === today);
}

/**
 * 获取连续打卡天数
 */
export function getStreak(): number {
  const records = getDailyRecords();
  if (records.length === 0) return 0;
  let streak = 0;
  const today = new Date();
  // 从今天往前数
  for (let i = 0; i < 366; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toDateString();
    const found = records.find((r) => r.date === dateStr);
    if (found && found.answered) {
      streak++;
    } else if (i > 0) {
      // 今天没答但昨天答了 → streak 仍然有效
      // 今天没答且昨天也没答 → 断链
      break;
    }
  }
  return streak;
}

/**
 * 获取历史最高连续打卡天数
 */
export function getLongestStreak(): number {
  const records = getDailyRecords();
  if (records.length === 0) return 0;

  const dates = records
    .filter((r) => r.answered)
    .map((r) => new Date(r.date))
    .sort((a, b) => b.getTime() - a.getTime());

  if (dates.length === 0) return 0;

  let best = 1;
  let cur = 1;
  for (let i = 1; i < dates.length; i++) {
    const diff = (dates[i - 1].getTime() - dates[i].getTime()) / (1000 * 60 * 60 * 24);
    if (Math.round(diff) <= 1) {
      cur++;
    } else {
      best = Math.max(best, cur);
      cur = 1;
    }
  }
  return Math.max(best, cur);
}

/**
 * 提交今日答题记录
 */
export function submitDailyRecord(
  questionId: string,
  optionIndex: number,
  score: number,
) {
  const today = new Date().toDateString();
  const records = getDailyRecords();
  const existing = records.findIndex((r) => r.date === today);
  const entry = {
    date: today,
    questionId,
    optionIndex,
    score,
    answered: true,
  };
  if (existing >= 0) {
    records[existing] = entry;
  } else {
    records.push(entry);
  }
  uni.setStorageSync("daily_records", JSON.stringify(records));
}

export function getDailyRecords(): DailyRecord[] {
  try {
    const raw = uni.getStorageSync("daily_records");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** 获取指定日期的答题记录 */
export function getRecordForDate(date: Date): DailyRecord | undefined {
  const dateStr = date.toDateString();
  return getDailyRecords().find((r) => r.date === dateStr);
}

// ===== 内耗等级三档（今日诊断屏） =====

/** 每日一题分数分档：≥25 极度 / 12–24 轻度 / ≤11 正常 */
export type NeihaoBand = "high" | "mid" | "low";

export function getScoreBand(score: number): NeihaoBand {
  if (score >= 25) return "high";
  if (score >= 12) return "mid";
  return "low";
}

export interface NeihaoLevelCounts {
  high: number;
  mid: number;
  low: number;
}

/** daily_records 累计天数按当日分数分档统计（跳过/0 分计入正常档） */
export function getLevelCounts(): NeihaoLevelCounts {
  const counts: NeihaoLevelCounts = { high: 0, mid: 0, low: 0 };
  for (const record of getDailyRecords()) {
    if (!record.answered) continue;
    const score = typeof record.score === "number" ? record.score : 0;
    counts[getScoreBand(score)]++;
  }
  return counts;
}
