// 用户同意订阅后登记一条「次日打卡提醒」。
// 每个 openid 只保留一条待提醒，重复订阅会覆盖提醒日期。
const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const COLLECTION = "daily_reminders";

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return { ok: false, msg: "missing openid" };
  }

  const streak = Number(event.streak) || 0;
  const remindDate = dateStr(addDays(bjNow(), 1));
  const now = db.serverDate();

  const coll = db.collection(COLLECTION);
  const existed = await coll.where({ openid: OPENID }).limit(1).get();

  if (existed.data.length > 0) {
    await coll.doc(existed.data[0]._id).update({
      data: { streak, remindDate, updatedAt: now },
    });
  } else {
    await coll.add({
      data: { openid: OPENID, streak, remindDate, createdAt: now },
    });
  }

  return { ok: true, remindDate };
};

// 云函数运行时是 UTC，这里显式换成北京时间（中国无夏令时）
function bjNow() {
  return new Date(Date.now() + 8 * 3600 * 1000);
}

function addDays(d, n) {
  const t = new Date(d.getTime());
  t.setUTCDate(t.getUTCDate() + n);
  return t;
}

function dateStr(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
