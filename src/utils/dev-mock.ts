/**
 * dev-mock — H5 开发环境签到数据注入工具
 *
 * 用法：在浏览器控制台输入
 *   __dev.injectRecords(15)   // 注入过去 15 天的模拟打卡记录
 *   __dev.injectRecords(30)   // 注入过去 30 天
 *   __dev.clearRecords()      // 清空所有打卡记录
 *   __dev.resetAll()          // 清空打卡 + 解锁 + 奖励
 */

import {
  clearDailyCache,
  getDailyRecords,
} from "@/composables/use-question-generator";

// H5 检测：uni-app H5 端有 window，小程序没有
const isH5 = typeof window !== "undefined";

function isDev(): boolean {
  try {
    const mode = (import.meta as any).env?.MODE;
    return mode === "development" || mode === "dev";
  } catch {
    return false;
  }
}

/** 注入过去 N 天的模拟打卡记录 */
function injectRecords(days: number) {
  if (!isH5 || !isDev()) {
    console.warn("[dev-mock] 仅在 H5 开发环境可用");
    return;
  }

  const today = new Date();
  const recordMap = new Map<string, ReturnType<typeof getDailyRecords>[number]>();

  // 保留已有记录
  for (const r of getDailyRecords()) {
    recordMap.set(r.date, r);
  }

  for (let i = days; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toDateString();

    if (recordMap.has(dateStr)) continue; // 不覆盖已有

    // 临时修改缓存 ⇒ 伪造当日题目
    clearDailyCache();
    // 直接操作 storage 写入伪造记录，避免依赖 getDailyQuestion 的缓存
    const seed = dateStr.split("").reduce((s, c) => (s * 31 + c.charCodeAt(0)) & 0x7fffffff, 0);
    const id = `daily-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const scores = [30, 14, 8, 0];
    const optionIndex = Math.floor(Math.random() * 4);
    const score = scores[optionIndex];

    recordMap.set(dateStr, {
      date: dateStr,
      questionId: id,
      optionIndex,
      score,
      answered: true,
    });
  }

  // 排序后写回
  const sorted = Array.from(recordMap.values()).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  uni.setStorageSync("daily_records", JSON.stringify(sorted));

  console.log(`[dev-mock] 已注入 ${days + 1} 天打卡记录（含今天），总计 ${sorted.length} 条`);
}

/** 清空所有打卡记录 */
function clearRecords() {
  uni.removeStorageSync("daily_records");
  clearDailyCache();
  console.log("[dev-mock] 打卡记录已清空");
}

/** 全部重置：打卡 + 解锁 + 奖励 */
function resetAll() {
  uni.removeStorageSync("daily_records");
  uni.removeStorageSync("unlocked_features");
  uni.removeStorageSync("daily_new_unlocks");
  uni.removeStorageSync("reward_shown_date");
  clearDailyCache();
  console.log("[dev-mock] 全部重置完成");
}

/** 打印当前记录摘要 */
function printRecords() {
  const records = getDailyRecords();
  if (records.length === 0) {
    console.log("[dev-mock] 暂无打卡记录");
    return;
  }
  const summary = records
    .filter((r) => r.answered)
    .map((r) => `${r.date} → ${r.score}分 (选项${"ABCD"[r.optionIndex]})`);
  console.log(`[dev-mock] 共 ${summary.length} 条记录:\n` + summary.join("\n"));
}

export function installDevTools() {
  if (!isH5 || !isDev()) return;

  (window as any).__dev = {
    injectRecords,
    clearRecords,
    resetAll,
    printRecords,
  };

  console.log(
    "%c[dev-mock] 开发工具已就绪 %c试试:\n" +
      "  __dev.injectRecords(15)  // 注入15天模拟数据\n" +
      "  __dev.printRecords()    // 查看记录\n" +
      "  __dev.resetAll()        // 全部重置",
    "font-weight:bold;color:#cc4b37",
    "color:#666",
  );
}
