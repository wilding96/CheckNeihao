// 定时推送「每日打卡提醒」。
// 触发方式：云函数定时触发器（见 config.json，每天 10:00 跑一次）。
// 注意：微信订阅消息是一次性的，每个用户每 accept 一次只能推一条。
// 发送方式：定时触发器没有小程序云调用上下文，改用小程序 access_token 直调微信 HTTP 接口。
const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const APPID = "wx19bb32dd6dd48aba";
const TEMPLATE_ID = "nYTN9ulBnKmUxEjBgJNHYfEqtgAWUJyhcrKRgvQ3JAY";
const COLLECTION = "daily_reminders";
const PAGE = "pages/daily/index";
// 消息打开的小程序版本：developer=开发版，trial=体验版，formal=正式版
const MINIPROGRAM_STATE = "trial";

const STABLE_TOKEN_URL = "https://api.weixin.qq.com/cgi-bin/stable_token";
const SUBSCRIBE_SEND_URL =
  "https://api.weixin.qq.com/cgi-bin/message/subscribe/send";

exports.main = async () => {
  const nowBj = bjNow();
  const today = dateStr(nowBj);
  const coll = db.collection(COLLECTION);

  const appSecret = process.env.WX_APPSECRET;
  if (!appSecret) {
    return { ok: false, error: "missing WX_APPSECRET" };
  }

  const totalRes = await coll.count();

  // 取今天及之前到期的提醒（日常量级 100 条上限足够）
  const res = await coll.where({ remindDate: _.lte(today) }).limit(100).get();

  let sent = 0;
  let failed = 0;
  const errors = [];
  let accessToken = "";

  for (const item of res.data) {
    try {
      if (!accessToken) {
        accessToken = await fetchAccessToken(appSecret, false);
      }
      let result = await sendSubscribeMessage(accessToken, item, nowBj);

      // 40001 / 42001：access_token 失效，强制刷新后重试一次
      const firstCode = Number(result && result.errcode);
      if (firstCode === 40001 || firstCode === 42001) {
        accessToken = await fetchAccessToken(appSecret, true);
        result = await sendSubscribeMessage(accessToken, item, nowBj);
      }

      const errCode =
        result && result.errcode !== undefined ? Number(result.errcode) : -1;
      if (errCode !== 0) {
        const errMsg = (result && result.errmsg) || "subscribe send failed";
        const err = new Error(errMsg);
        err.errCode = errCode;
        err.errMsg = errMsg;
        throw err;
      }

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

// 稳定版接口调用凭据（不需要 IP 白名单）
async function fetchAccessToken(appSecret, forceRefresh) {
  const res = await fetch(STABLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credential",
      appid: APPID,
      secret: appSecret,
      force_refresh: Boolean(forceRefresh),
    }),
  });
  if (!res.ok) {
    const err = new Error(`stable_token HTTP ${res.status}`);
    err.errCode = -1;
    throw err;
  }
  const data = await res.json();
  if (!data || !data.access_token) {
    const errMsg = (data && data.errmsg) || "stable_token failed";
    const err = new Error(errMsg);
    err.errCode =
      data && data.errcode !== undefined ? Number(data.errcode) : -1;
    err.errMsg = errMsg;
    throw err;
  }
  return data.access_token;
}

async function sendSubscribeMessage(accessToken, item, nowBj) {
  const res = await fetch(
    `${SUBSCRIBE_SEND_URL}?access_token=${encodeURIComponent(accessToken)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        touser: item.openid,
        template_id: TEMPLATE_ID,
        page: PAGE,
        miniprogram_state: MINIPROGRAM_STATE,
        lang: "zh_CN",
        data: {
          thing10: { value: "坚持打卡，解锁新猫咪" },
          number6: { value: String(item.streak || 0) },
          thing1: { value: "NEI HAO · 每日一题" },
          time4: { value: formatTime(nowBj) },
        },
      }),
    }
  );
  if (!res.ok) {
    const err = new Error(`subscribe/send HTTP ${res.status}`);
    err.errCode = -1;
    throw err;
  }
  return res.json();
}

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
