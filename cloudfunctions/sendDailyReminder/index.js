// 定时推送「每日打卡提醒」。
// 触发方式：云函数定时触发器（见 config.json，每天 20:00 跑一次）。
// 注意：微信订阅消息是一次性的，每个用户每 accept 一次只能推一条。
const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const TEMPLATE_ID = "nYTN9ulBnKmUxEjBgJNHYfEqtgAWUJyhcrKRgvQ3JAY";
const COLLECTION = "daily_reminders";
const PAGE = "pages/daily/index";
// 消息打开的小程序版本：developer=开发版，trial=体验版，formal=正式版
const MINIPROGRAM_STATE = "trial";

exports.main = async () => {
  const nowBj = bjNow();
  const today = dateStr(nowBj);
  const coll = db.collection(COLLECTION);

  const totalRes = await coll.count();

  // 取今天及之前到期的提醒（日常量级 100 条上限足够）
  const res = await coll.where({ remindDate: _.lte(today) }).limit(100).get();

  let sent = 0;
  let failed = 0;
  const errors = [];

  for (const item of res.data) {
    try {
      await cloud.openapi.subscribeMessage.send({
        touser: item.openid,
        templateId: TEMPLATE_ID,
        page: PAGE,
        miniprogramState: MINIPROGRAM_STATE,
        data: {
          thing10: { value: "坚持打卡，解锁新猫咪" },
          number6: { value: String(item.streak || 0) },
          thing1: { value: "NEI HAO · 每日一题" },
          time4: { value: formatTime(nowBj) },
        },
      });
      sent += 1;
      // 发送成功：一次授权只能发一条，删掉记录
      await coll.doc(item._id).remove();
    } catch (err) {
      // 43101 用户拒收 / 额度已用等，均不再重试
      failed += 1;
      const errCode = Number(err && err.errCode);
      errors.push({
        openid: item.openid,
        errCode: err && err.errCode,
        errMsg: (err && (err.errMsg || err.message)) || String(err),
      });
      console.error("[sendDailyReminder] send failed", item.openid, err);

      if (errCode === 43101) {
        // 用户拒收/未授权：一次性额度已失效，重试无意义
        await coll.doc(item._id).remove();
      } else {
        // 临时错误（access_token、网络等）：保留记录，最多重试 3 次
        const retryCount = Number(item.retryCount || 0) + 1;
        if (retryCount >= 3) {
          await coll.doc(item._id).remove();
        } else {
          await coll.doc(item._id).update({ data: { retryCount } });
        }
      }
    }
  }

  return {
    ok: true,
    today,
    total: totalRes.total,
    due: res.data.length,
    sent,
    failed,
    errors,
  };
};

// 云函数运行时是 UTC，这里显式换成北京时间（中国无夏令时）
function bjNow() {
  return new Date(Date.now() + 8 * 3600 * 1000);
}

function dateStr(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatTime(d) {
  const y = d.getUTCFullYear();
  const mo = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const h = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  return `${y}年${mo}月${day}日 ${h}:${mi}`;
}
