const cloud = require("wx-server-sdk");
const { ApiError } = require("./domain");
const { dispatch } = require("./handlers");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

exports.main = async (event = {}) => {
    const { OPENID } = cloud.getWXContext();
    const action = String(event.action || "");
    if (!OPENID) {
        return { ok: false, code: "UNAUTHORIZED", message: "登录状态无效" };
    }

    try {
        const data = await dispatch(
            {
                cloud,
                db,
                _: db.command,
                openid: OPENID,
            },
            action,
            event.data || {},
        );
        return { ok: true, data };
    } catch (error) {
        if (error instanceof ApiError) {
            return { ok: false, code: error.code, message: error.message };
        }
        console.error("[spendApi]", action, error?.code || "INTERNAL");
        return {
            ok: false,
            code: "INTERNAL",
            message: "服务暂时不可用，请稍后重试",
        };
    }
};
