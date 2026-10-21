const { ApiError } = require("./domain");

async function assertSafeText(cloud, openid, content) {
    try {
        const response = await cloud.openapi.security.msgSecCheck({
            openid,
            scene: 2,
            version: 2,
            content,
        });

        if (response && response.errCode) {
            throw new ApiError(
                "CONTENT_CHECK_UNAVAILABLE",
                "内容检测暂不可用，请稍后重试",
            );
        }

        if (response?.result?.suggest !== "pass") {
            throw new ApiError(
                "CONTENT_REJECTED",
                "内容未通过安全检测，请修改后重试",
            );
        }
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(
            "CONTENT_CHECK_UNAVAILABLE",
            "内容检测暂不可用，请稍后重试",
        );
    }
}

module.exports = { assertSafeText };
