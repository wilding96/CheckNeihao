const cloud = require("wx-server-sdk");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const REQUESTS = "spend_requests";
const SUBSCRIPTIONS = "spend_result_subscriptions";
const TEMPLATE_ID = "6kMjhJx_ecHw2IA7KUZ9G9xvIrebUnCzHcSd2f8x0XI";

function toMillis(value) {
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return value;
    return new Date(value).getTime();
}

function outcome(yesCount, noCount) {
    if (yesCount > noCount) return "approved";
    if (noCount > yesCount) return "rejected";
    return "undecided";
}

function resultStatus(doc, now) {
    if (doc.status !== "pending") return doc.status;
    const yesCount = Number(doc.yesCount || 0);
    const noCount = Number(doc.noCount || 0);
    const minVotes = Number(doc.minVotes ?? 3);
    if (minVotes > 0 && yesCount + noCount >= minVotes) {
        return outcome(yesCount, noCount);
    }
    if (toMillis(doc.expiresAt) <= now) {
        return outcome(yesCount, noCount);
    }
    return "pending";
}

function resultLabel(status) {
    if (status === "approved") return "成功";
    if (status === "rejected") return "未通过";
    return "未决";
}

function truncateThing(value, maxLength = 20) {
    return Array.from(String(value || "")).slice(0, maxLength).join("");
}

async function getRequest(requestId) {
    try {
        const result = await db.collection(REQUESTS).doc(requestId).get();
        return result.data;
    } catch {
        return null;
    }
}

exports.main = async () => {
    const now = Date.now();
    const result = await db.collection(SUBSCRIPTIONS).limit(100).get();
    const pending = result.data.filter((item) => !item.sentAt);
    let sent = 0;

    for (const subscription of pending) {
        const doc = await getRequest(subscription.requestId);
        if (!doc || doc.status === "revoked") continue;
        const status = resultStatus(doc, now);
        if (status === "pending") continue;

        const yesCount = Number(doc.yesCount || 0);
        const noCount = Number(doc.noCount || 0);
        const totalVotes = yesCount + noCount;
        const page =
            doc.visibility === "public"
                ? `/pages/spend-public/index?requestId=${subscription.requestId}`
                : `/pages/spend-detail/index?requestId=${subscription.requestId}`;

        try {
            await cloud.openapi.subscribeMessage.send({
                touser: subscription.ownerOpenid,
                templateId: TEMPLATE_ID,
                page,
                data: {
                    number1: { value: `${totalVotes}人` },
                    thing1: { value: truncateThing(doc.productName) },
                    phrase1: { value: resultLabel(status) },
                    thing2: {
                        value: truncateThing(
                            `共${totalVotes}人投票，点击查看结果`,
                        ),
                    },
                },
                miniprogramState: "formal",
                lang: "zh_CN",
            });
            await db
                .collection(SUBSCRIPTIONS)
                .doc(subscription._id)
                .update({
                    data: {
                        sentAt: new Date(),
                        resultStatus: status,
                    },
                });
            if (doc.status === "pending") {
                await db.collection(REQUESTS).doc(subscription.requestId).update({
                    data: {
                        status,
                        updatedAt: new Date(),
                    },
                });
            }
            sent += 1;
        } catch (error) {
            console.error(
                "[sendSpendResultReminders]",
                subscription.requestId,
                error?.errCode || "UNKNOWN",
            );
        }
    }
    return { checked: pending.length, sent };
};
