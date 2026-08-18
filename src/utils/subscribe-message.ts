/**
 * subscribe-message — 订阅消息预留接口
 *
 * 上线启用步骤：
 *  1. 微信公众平台 → 功能 → 订阅消息 → 选用「每日打卡提醒」类模板
 *  2. 把模板 ID 填入下方 SUBSCRIBE_TEMPLATES.dailyReminder
 *  3. 无需改其他代码；未配置模板时本模块为纯 no-op
 *
 * 注意：requestSubscribeMessage 必须由用户点击行为触发，
 * 当前调用点在每日一题打卡提交后的处理流程中。
 */

const SUBSCRIBE_TEMPLATES = {
    /** TODO: 填写「每日打卡提醒」订阅消息模板 ID */
    dailyReminder: "",
} as const;

/** 是否已配置模板（未配置时所有调用静默跳过） */
export function isSubscribeEnabled(): boolean {
    return SUBSCRIBE_TEMPLATES.dailyReminder.length > 0;
}

/**
 * 请求订阅「每日打卡提醒」。
 * 未配置模板 / 用户拒绝 / 平台不支持时返回 false，不影响主流程。
 */
export function requestDailyReminder(): Promise<boolean> {
    const templateId = SUBSCRIBE_TEMPLATES.dailyReminder;
    if (!templateId) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
        try {
            const ua = uni as any;
            if (typeof ua.requestSubscribeMessage !== "function") {
                resolve(false);
                return;
            }
            ua.requestSubscribeMessage({
                tmplIds: [templateId],
                success: (res: any) => {
                    resolve(res[templateId] === "accept");
                },
                fail: () => resolve(false),
            });
        } catch {
            resolve(false);
        }
    });
}

/** 记录「今天已请求过」，避免每次打卡都弹订阅授权 */
export function markSubscribeAskedToday() {
    try {
        uni.setStorageSync("subscribe_asked_date", new Date().toDateString());
    } catch {
        /* 静默 */
    }
}

export function hasAskedSubscribeToday(): boolean {
    try {
        return uni.getStorageSync("subscribe_asked_date") === new Date().toDateString();
    } catch {
        return false;
    }
}

/** 打卡提交后调用：每天最多请求一次订阅授权 */
export function tryRequestDailyReminderOnCheckin() {
    if (hasAskedSubscribeToday()) return;
    markSubscribeAskedToday();
    requestDailyReminder();
}
