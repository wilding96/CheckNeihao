/**
 * reminder-cloud — 微信云开发「每日打卡提醒」桥接
 *
 * 仅在微信小程序（MP-WEIXIN）生效；H5 等其它端为 no-op。
 * 依赖云函数（见 /cloudfunctions）：
 *  - addReminder：登记一条次日提醒
 *  - sendDailyReminder：定时推送（每天 20:00）
 */

/** 用户同意订阅后，登记一条次日提醒；成功返回 true */
export function registerDailyReminder(streak: number): Promise<boolean> {
    if (typeof wx === "undefined" || !wx.cloud) {
        return Promise.resolve(false);
    }
    return wx.cloud
        .callFunction({
            name: "addReminder",
            data: { streak },
        })
        .then((res: any) => res?.result?.ok === true)
        .catch(() => false);
}
