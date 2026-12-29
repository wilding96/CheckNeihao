/**
 * use-guide — 一次性漫游引导的本地进度存取
 *
 * 约定：每个引导使用独立 key `neihao_guide_<name>_v1`，
 * 只在用户完成最后一步或点「跳过」时写入 true；仅浏览不写。
 * 另有全局忽略 key `neihao_guide_all_ignored_v1`（item 87「不再提示」）：
 * 写入后 `hasSeenGuide()` 对任何引导 key 都返回 true，23 个宿主守卫与 GuideTour 自动不再弹，
 * 只影响引导判断，不碰其它 storage。
 * 所有 storage 访问都包 try/catch，失败时按「未看过」处理且不抛错。
 */

export interface GuideStep {
    /** 目标选择器（只用 class，小程序选择器仅支持基础组合） */
    target: string;
    /** 可选标题 */
    title?: string;
    /** 讲解正文 */
    text: string;
    /** 目标不存在时是否直接跳过该步（默认 false：重试约 1.2s 后跳过） */
    optional?: boolean;
}

/** 全局忽略所有引导的开关 key（不计入 23 个逐引导 key；沿用 _v1 风格，不升 v2） */
export const GUIDE_IGNORE_ALL_KEY = "neihao_guide_all_ignored_v1";

/** 用户是否已点过「不再提示」（全局忽略所有引导）；严格 === true */
export function hasIgnoredAllGuides(): boolean {
    try {
        return uni.getStorageSync(GUIDE_IGNORE_ALL_KEY) === true;
    } catch {
        return false;
    }
}

/** 标记全局忽略所有引导（失败静默，不抛错） */
export function markAllGuidesIgnored(): void {
    try {
        uni.setStorageSync(GUIDE_IGNORE_ALL_KEY, true);
    } catch {
        // storage 不可用时静默，不影响本轮引导
    }
}

/** 该引导是否已完成（或已跳过）；全局忽略时一律视为已看过 */
export function hasSeenGuide(key: string): boolean {
    if (hasIgnoredAllGuides()) return true;
    try {
        return uni.getStorageSync(key) === true;
    } catch {
        return false;
    }
}

/** 标记引导已完成（失败静默，不抛错） */
export function markGuideSeen(key: string): void {
    try {
        uni.setStorageSync(key, true);
    } catch {
        // storage 不可用时静默，不影响本轮引导
    }
}
