/**
 * use-unlocks — 连续签到奖励体系
 *
 * 纯 localStorage 实现。用户在连续签到达到里程碑时自动解锁对应奖励。
 *
 * 里程碑:
 *   3 天 — 限定猫咪配色
 *   7 天 — 专属释放主题
 *   14 天 — 解锁 MIX 混题模式
 *   30 天 — 大师勋章（可分享）
 *
 * 用法:
 *   const { checkUnlocks, unlockedItems, nextMilestone, progress } = useUnlocks()
 *   checkUnlocks(streakDay)  // 在 submitDailyRecord 后调用
 */

import { ref, computed } from "vue";

interface UnlockItem {
  key: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number; // streak day
}

const UNLOCKS: UnlockItem[] = [
  {
    key: "cat-special",
    name: "异色猫咪",
    description: "解锁限定猫咪配色，释放海报出现稀有花色",
    icon: "🐱",
    unlockedAt: 3,
  },
  {
    key: "theme-exclusive",
    name: "专属释放主题",
    description: "解锁隐藏版释放器外观",
    icon: "✦",
    unlockedAt: 7,
  },
  {
    key: "mix-mode",
    name: "混题模式",
    description: "五个场景的内耗雨露均沾，一次测个够",
    icon: "MIX",
    unlockedAt: 14,
  },
  {
    key: "badge-master",
    name: "内耗大师",
    description: "你已经把内耗坚持成了一种荣誉，值得一枚勋章",
    icon: "⚡",
    unlockedAt: 30,
  },
];

const STORAGE_KEY = "unlocked_features";

function loadUnlocks(): string[] {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveUnlocks(keys: string[]) {
  uni.setStorageSync(STORAGE_KEY, JSON.stringify(keys));
}

export function useUnlocks() {
  const unlockedKeys = ref<string[]>(loadUnlocks());

  const unlockedItems = computed(() =>
    UNLOCKS.filter((u) => unlockedKeys.value.includes(u.key)),
  );

  /** 下一个待解锁里程碑 */
  const nextMilestone = computed(() => {
    const maxDay = Math.max(
      ...unlockedItems.value.map((u) => u.unlockedAt),
      0,
    );
    const next = UNLOCKS.find((u) => u.unlockedAt > maxDay && !unlockedKeys.value.includes(u.key));
    if (!next) return null;
    return {
      ...next,
      progress: 0 as number, // 由 checkUnlocks 填充
      needed: next.unlockedAt as number,
    };
  });

  /**
   * 在签到后调用，检查是否到达新的里程碑
   * @param streakDay 当前连续签到天数
   * @returns 本次新解锁的条目列表
   */
  function checkUnlocks(streakDay: number): UnlockItem[] {
    const newlyUnlocked: UnlockItem[] = [];
    const currentKeys = loadUnlocks();

    for (const item of UNLOCKS) {
      if (streakDay >= item.unlockedAt && !currentKeys.includes(item.key)) {
        currentKeys.push(item.key);
        newlyUnlocked.push(item);
      }
    }

    if (newlyUnlocked.length > 0) {
      saveUnlocks(currentKeys);
      unlockedKeys.value = currentKeys;
    }

    return newlyUnlocked;
  }

  /** 返回向下一个里程碑的进度 */
  function getProgress(currentStreak: number): { current: number; target: number; percent: number } | null {
    const maxUnlocked = Math.max(0, ...UNLOCKS.filter(u => unlockedKeys.value.includes(u.key)).map(u => u.unlockedAt));
    const next = UNLOCKS.find(u => u.unlockedAt > maxUnlocked);
    if (!next) return null;
    return {
      current: currentStreak,
      target: next.unlockedAt,
      percent: Math.min(100, Math.round((currentStreak / next.unlockedAt) * 100)),
    };
  }

  /** 检查是否已解锁某项 */
  function has(key: string): boolean {
    return unlockedKeys.value.includes(key);
  }

  /** 重新从本地读取已解锁项（页面 onShow 返回时刷新用） */
  function refresh() {
    unlockedKeys.value = loadUnlocks();
  }

  return {
    unlockedKeys,
    unlockedItems,
    nextMilestone,
    checkUnlocks,
    getProgress,
    has,
    refresh,
    allMilestones: UNLOCKS,
  };
}
