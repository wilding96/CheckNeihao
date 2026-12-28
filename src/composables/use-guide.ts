/**
 * use-guide — 一次性漫游引导的本地进度存取
 *
 * 约定：每个引导使用独立 key `neihao_guide_<name>_v1`，
 * 只在用户完成最后一步或点「跳过」时写入 true；仅浏览不写。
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

/** 该引导是否已完成（或已跳过） */
export function hasSeenGuide(key: string): boolean {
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
