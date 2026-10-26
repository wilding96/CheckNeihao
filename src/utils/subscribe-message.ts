/**
 * subscribe-message — 每日打卡提醒订阅消息
 *
 * 已配置微信「签到提醒」模板（编号 513）。
 * 模板字段（服务端 subscribeMessage.send 需按此填数据）：
 *  - 签到奖励      thing10  → 示例：连续打卡奖励已解锁
 *  - 累计签到天数  number6  → getStreak() 连续天数
 *  - 活动名称      thing1   → 示例：NEI HAO · 每日一题
 *  - 时间          time4    → 提醒时间，格式「2026年10月20日 15:30」
 *
 * 注意：
 *  - requestSubscribeMessage 必须由用户点击行为触发（本模块由结果页按钮调用）
 *  - 微信订阅消息为「一次性」：每次 accept 只允许服务端推送一条消息，
 *    真正推送由微信云开发完成：见 /cloudfunctions 与 @/utils/reminder-cloud。
 */

const SUBSCRIBE_TEMPLATES = {
    /** 微信「签到提醒」模板 ID（编号 513） */
    dailyReminder: "nYTN9ulBnKmUxEjBgJNHYfEqtgAWUJyhcrKRgvQ3JAY",
    /** 临时「活动参与结果通知」模板，用于验证订阅授权弹窗 */
    spendResult: "pXoKRLcVaWHDOE9PJnQ1-K-l6rhw0Dog3oiqVMSu3fU",
} as const;

export const SPEND_RESULT_TEMPLATE_ID = SUBSCRIBE_TEMPLATES.spendResult;

/** 订阅结果状态 */
export type SubscribeResult =
    | "accepted"     // 用户同意订阅
    | "rejected"     // 用户拒绝或关闭授权
    | "disabled"     // 尚未配置模板 ID
    | "unsupported"; // 平台不支持 / 调用异常

/** 是否已配置模板（未配置时所有调用静默跳过） */
export function isSubscribeEnabled(): boolean {
    return SUBSCRIBE_TEMPLATES.dailyReminder.length > 0;
}

/**
 * 请求订阅「每日打卡提醒」。
 * 返回明确结果，调用方据此给用户反馈。
 */
export function requestDailyReminder(): Promise<SubscribeResult> {
    return requestTemplateSubscription(SUBSCRIBE_TEMPLATES.dailyReminder);
}

export function requestSpendResultReminder(): Promise<SubscribeResult> {
    return requestTemplateSubscription(SPEND_RESULT_TEMPLATE_ID);
}

function requestTemplateSubscription(
    templateId: string,
): Promise<SubscribeResult> {
    if (!templateId) return Promise.resolve("disabled");
    return new Promise<SubscribeResult>((resolve) => {
        try {
            const ua = uni as any;
            const wxRequester =
                typeof wx !== "undefined" &&
                typeof wx.requestSubscribeMessage === "function"
                    ? wx.requestSubscribeMessage.bind(wx)
                    : null;
            const requester =
                wxRequester ||
                (typeof ua.requestSubscribeMessage === "function"
                    ? ua.requestSubscribeMessage.bind(ua)
                    : null);
            if (!requester) {
                resolve("unsupported");
                return;
            }
            requester({
                tmplIds: [templateId],
                success: (res: any) => {
                    console.info(
                        "[subscribe-message] result",
                        templateId,
                        res[templateId],
                    );
                    resolve(res[templateId] === "accept" ? "accepted" : "rejected");
                },
                fail: (error: any) => {
                    console.warn("[subscribe-message]", templateId, error);
                    resolve("unsupported");
                },
            });
        } catch (error) {
            console.warn("[subscribe-message] request failed", error);
            resolve("unsupported");
        }
    });
}

/** 订阅结果 → 用户提示文案（供页面复用） */
export function subscribeResultMessage(result: SubscribeResult): string {
    switch (result) {
        case "accepted":
            return "已开启提醒，明天记得来打卡";
        case "rejected":
            return "已取消，想开随时再点";
        case "unsupported":
            return "当前环境暂不支持订阅消息";
        case "disabled":
            return "提醒功能即将上线";
    }
}
