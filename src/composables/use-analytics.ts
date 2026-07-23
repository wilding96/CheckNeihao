/**
 * use-analytics — 自定义事件埋点
 *
 * 封装 uni.reportAnalytics (WeChat) 和 console.log fallback。
 * 埋点事件需先在微信小程序后台「数据 > 自定义分析」注册。
 *
 * 已注册事件列表（全部可选）:
 *   page_view       — 页面曝光
 *   scene_select    — 选择场景 (param: sceneId)
 *   quiz_complete   — 完成场景答题 (params: sceneId, score, questionCount)
 *   daily_answer    — 完成每日一题 (params: score, sceneName)
 *   release_trigger — 触发释放器 (params: type: campfire|bubble|tub)
 *   share_click     — 点击分享 (params: from: result|daily|home)
 */

type EventName =
  | "page_view"
  | "scene_select"
  | "quiz_complete"
  | "daily_answer"
  | "release_trigger"
  | "share_click";

/** 判断是否为开发环境 */
function isDev(): boolean {
  try {
    // uni-app 的编译时变量
    return (import.meta as any).env?.MODE === "development";
  } catch {
    return false;
  }
}

/** 安全调用 uni.reportAnalytics，跨平台兼容 */
function reportNative(event: string, data: Record<string, string | number>) {
  try {
    // eslint-disable-next-line
    const ua = uni as any;
    if (typeof ua.reportAnalytics === "function") {
      ua.reportAnalytics(event, data);
    }
  } catch {
    // 静默失败 — analytics 不应影响主流程
  }
}

export function useAnalytics() {
  function track(event: EventName, data?: Record<string, string | number>) {
    const payload = data ?? {};

    if (isDev()) {
      console.log(`[Analytics] ${event}`, JSON.stringify(payload));
    }

    reportNative(event, payload);
  }

  /** 页面曝光（在页面 onLoad / onMounted 中调用） */
  function trackPageView(pageName: string) {
    track("page_view", { page: pageName });
  }

  /** 场景选择 */
  function trackSceneSelect(sceneId: string) {
    track("scene_select", { sceneId });
  }

  /** 场景答题完成 */
  function trackQuizComplete(sceneId: string, score: number, questionCount: number) {
    track("quiz_complete", { sceneId, score: Math.round(score), questions: questionCount });
  }

  /** 每日一题完成 */
  function trackDailyAnswer(score: number, sceneName: string) {
    track("daily_answer", { score, scene: sceneName });
  }

  /** 触发释放器 */
  function trackRelease(type: string) {
    track("release_trigger", { type });
  }

  /** 点击分享 */
  function trackShare(from: string) {
    track("share_click", { from });
  }

  return {
    track,
    trackPageView,
    trackSceneSelect,
    trackQuizComplete,
    trackDailyAnswer,
    trackRelease,
    trackShare,
  };
}
