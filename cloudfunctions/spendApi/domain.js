const crypto = require("node:crypto");

const MIN_VOTES = 3;
const REQUEST_TTL_MS = 24 * 60 * 60 * 1000;
const REPORT_HIDE_THRESHOLD = 3;
const MAX_IMAGES = 3;
const PUBLIC_AGREEMENT_VERSION = "2026-10-24-v1";
const MAX_PRODUCT_NAME = 40;
const MAX_REASON = 120;
const MAX_ALTERNATIVE = 80;
const PUBLIC_CATEGORIES = new Set([
    "life",
    "relationship",
    "work",
    "study",
    "consumption",
    "other",
]);
const PUBLIC_REPORT_REASONS = new Set([
    "privacy",
    "offensive",
    "spam",
    "other",
]);
const PUBLIC_CATEGORY_ALIASES = {
    food: "life",
    daily: "life",
    experience: "life",
    digital: "consumption",
    fashion: "consumption",
};
const ANONYMOUS_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ALLOWED_REASON_TAGS = new Set([
    "needless",
    "alternative",
    "expensive",
    "support",
]);
const REASON_TAG_ORDER = Array.from(ALLOWED_REASON_TAGS);

class ApiError extends Error {
    constructor(code, message) {
        super(message);
        this.name = "ApiError";
        this.code = code;
    }
}

function charLength(value) {
    return Array.from(String(value || "")).length;
}

function toMillis(value) {
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return value;
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
}

function deriveStatus(
    status,
    yesCount,
    noCount,
    expiresAt,
    now = Date.now(),
    minVotes = MIN_VOTES,
) {
    if (status !== "pending") return status;
    const target = Number(minVotes);
    const total = yesCount + noCount;
    if (target > 0 && total >= target) {
        return settleAfterVote(yesCount, noCount, target);
    }
    if (toMillis(expiresAt) <= now) {
        return settleAfterVote(yesCount, noCount, 0);
    }
    return "pending";
}

function settleAfterVote(yesCount, noCount, minVotes = MIN_VOTES) {
    const target = Number(minVotes);
    if (target > 0 && yesCount + noCount < target) return "pending";
    if (yesCount > noCount) return "approved";
    if (noCount > yesCount) return "rejected";
    return "undecided";
}

function priceToCents(input) {
    const raw = String(input ?? "").trim();
    if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(raw)) {
        throw new ApiError("INVALID_PRICE", "价格需为 0.01～99999.99 元，最多两位小数");
    }

    const [yuan, fraction = ""] = raw.split(".");
    const cents = Number(yuan) * 100 + Number(fraction.padEnd(2, "0"));
    if (cents < 1 || cents > 9999999) {
        throw new ApiError("INVALID_PRICE", "价格需为 0.01～99999.99 元");
    }
    return cents;
}

function formatPrice(cents) {
    return (Number(cents || 0) / 100).toFixed(2);
}

function normalizeCreateInput(input = {}) {
    const productName = String(input.productName ?? "").trim();
    const reason = String(input.reason ?? "").trim();
    const alternative = String(input.alternative ?? "").trim();
    const clientRequestId = String(input.clientRequestId ?? "").trim();
    const rawPrice = String(input.price ?? "").trim();
    const priceCents = rawPrice ? priceToCents(rawPrice) : 0;

    if (charLength(productName) < 2 || charLength(productName) > MAX_PRODUCT_NAME) {
        throw new ApiError("INVALID_PRODUCT", "事项名称需为 2～40 个字符");
    }
    if (charLength(reason) < 5 || charLength(reason) > MAX_REASON) {
        throw new ApiError("INVALID_REASON", "理由需为 5～120 个字符");
    }
    if (charLength(alternative) > MAX_ALTERNATIVE) {
        throw new ApiError("INVALID_ALTERNATIVE", "替代方案不能超过 80 个字符");
    }
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(clientRequestId)) {
        throw new ApiError("INVALID_REQUEST_ID", "请求标识无效，请重新提交");
    }

    return {
        productName,
        priceCents,
        reason,
        alternative,
        clientRequestId,
    };
}

function normalizeImageFileIds(value, clientRequestId) {
    const images = Array.isArray(value) ? value.map(String) : [];
    if (images.length > MAX_IMAGES) {
        throw new ApiError("TOO_MANY_IMAGES", "每条最多上传 3 张图片");
    }
    if (new Set(images).size !== images.length) {
        throw new ApiError("DUPLICATE_IMAGE", "不能重复上传同一张图片");
    }

    const prefix = `cloud://`;
    const path = `/spend-images/${clientRequestId}/`;
    for (const fileId of images) {
        if (
            !fileId.startsWith(prefix) ||
            !fileId.includes(path) ||
            !/\.(?:jpe?g|png|webp)$/i.test(fileId)
        ) {
            throw new ApiError("INVALID_IMAGE", "图片上传信息无效，请重新选择");
        }
    }
    return images;
}

function normalizePublishOptions(input = {}) {
    const visibility = String(input.visibility ?? "private");
    if (visibility === "private") {
        return { visibility, publicCategory: null };
    }
    if (visibility !== "public") {
        throw new ApiError("INVALID_VISIBILITY", "发布范围无效");
    }

    const publicCategory = String(input.publicCategory ?? "");
    if (!PUBLIC_CATEGORIES.has(publicCategory)) {
        throw new ApiError("INVALID_PUBLIC_CATEGORY", "请选择公开分类");
    }
    return { visibility, publicCategory };
}

function normalizePublicAgreement(input = {}) {
    const visibility = String(input.visibility ?? "private");
    if (visibility !== "public") return null;
    if (input.agreementAccepted !== true) {
        throw new ApiError(
            "PUBLIC_AGREEMENT_REQUIRED",
            "请先确认公开规则",
        );
    }
    return PUBLIC_AGREEMENT_VERSION;
}

function normalizeStoredPublicCategory(value) {
    const category = String(value ?? "");
    if (PUBLIC_CATEGORIES.has(category)) return category;
    return PUBLIC_CATEGORY_ALIASES[category] || "other";
}

function normalizeVoteTarget(input = {}) {
    const value = Number(input.minVotes ?? MIN_VOTES);
    if (
        !Number.isInteger(value) ||
        (value !== 0 && value < 3) ||
        value > 100
    ) {
        throw new ApiError("INVALID_VOTE_TARGET", "票数需为 3～100 或不限");
    }
    return value;
}

function normalizeVoteInput(input = {}) {
    const vote = String(input.vote ?? "");
    const reasonTag = input.reasonTag ? String(input.reasonTag) : "";
    if (vote !== "yes" && vote !== "no") {
        throw new ApiError("INVALID_VOTE", "请选择可以下单或再想想");
    }
    if (reasonTag && !ALLOWED_REASON_TAGS.has(reasonTag)) {
        throw new ApiError("INVALID_REASON_TAG", "投票理由无效");
    }
    return { vote, reasonTag };
}

function normalizeReportReason(input = {}) {
    const reason = String(input.reason ?? "");
    if (!PUBLIC_REPORT_REASONS.has(reason)) {
        throw new ApiError("INVALID_REPORT_REASON", "请选择举报原因");
    }
    return reason;
}

function summarizeVoteTags(votes = []) {
    const counts = new Map();
    for (const vote of votes) {
        const tag = String(vote?.reasonTag || "");
        if (!ALLOWED_REASON_TAGS.has(tag)) continue;
        counts.set(tag, (counts.get(tag) || 0) + 1);
    }

    return Array.from(counts, ([tag, count]) => ({ tag, count })).sort(
        (left, right) =>
            right.count - left.count ||
            REASON_TAG_ORDER.indexOf(left.tag) - REASON_TAG_ORDER.indexOf(right.tag),
    );
}

function hashValue(value) {
    return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function createShareToken() {
    return crypto.randomBytes(24).toString("hex");
}

function hashShareToken(token) {
    return hashValue(`share:${token}`);
}

function requestDocId(ownerOpenid, clientRequestId) {
    return hashValue(`request:${ownerOpenid}:${clientRequestId}`).slice(0, 32);
}

function voteDocId(requestId, voterOpenid) {
    return hashValue(`vote:${requestId}:${voterOpenid}`).slice(0, 32);
}

function reportDocId(requestId, reporterOpenid) {
    return hashValue(`report:${requestId}:${reporterOpenid}`).slice(0, 32);
}

function resultSubscriptionDocId(requestId, openid) {
    return hashValue(`result-subscription:${requestId}:${openid}`).slice(0, 32);
}

function notificationResultLabel(status) {
    if (status === "approved") return "成功";
    if (status === "rejected") return "未通过";
    if (status === "undecided") return "持平";
    if (status === "revoked") return "已撤回";
    return "处理中";
}

function anonymousAlias(requestId) {
    const digest = crypto
        .createHash("sha256")
        .update(`alias:${requestId}`)
        .digest();
    let alias = "";
    for (let index = 0; index < 6; index += 1) {
        alias += ANONYMOUS_ALPHABET[digest[index] % ANONYMOUS_ALPHABET.length];
    }
    return alias;
}

function isPubliclyVisible(doc) {
    return (
        doc?.visibility === "public" &&
        doc?.moderationStatus === "approved" &&
        doc?.status !== "revoked"
    );
}

function shouldHidePublic(reportCount) {
    return Number(reportCount || 0) >= REPORT_HIDE_THRESHOLD;
}

function startOfBeijingDay(now = Date.now()) {
    const beijing = new Date(now + 8 * 60 * 60 * 1000);
    const year = beijing.getUTCFullYear();
    const month = beijing.getUTCMonth();
    const day = beijing.getUTCDate();
    return new Date(Date.UTC(year, month, day) - 8 * 60 * 60 * 1000);
}

module.exports = {
    ALLOWED_REASON_TAGS,
    ApiError,
    MAX_ALTERNATIVE,
    MAX_IMAGES,
    MAX_PRODUCT_NAME,
    MAX_REASON,
    MIN_VOTES,
    PUBLIC_CATEGORIES,
    PUBLIC_AGREEMENT_VERSION,
    REPORT_HIDE_THRESHOLD,
    REQUEST_TTL_MS,
    anonymousAlias,
    charLength,
    createShareToken,
    deriveStatus,
    formatPrice,
    hashShareToken,
    isPubliclyVisible,
    normalizeCreateInput,
    normalizeImageFileIds,
    normalizePublishOptions,
    normalizePublicAgreement,
    normalizeReportReason,
    normalizeStoredPublicCategory,
    normalizeVoteInput,
    notificationResultLabel,
    normalizeVoteTarget,
    priceToCents,
    reportDocId,
    requestDocId,
    resultSubscriptionDocId,
    settleAfterVote,
    shouldHidePublic,
    startOfBeijingDay,
    summarizeVoteTags,
    toMillis,
    voteDocId,
};
