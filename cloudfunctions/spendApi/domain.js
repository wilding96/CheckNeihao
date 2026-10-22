const crypto = require("node:crypto");

const MIN_VOTES = 3;
const REQUEST_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PRODUCT_NAME = 40;
const MAX_REASON = 120;
const MAX_ALTERNATIVE = 80;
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

function deriveStatus(status, yesCount, noCount, expiresAt, now = Date.now()) {
    if (status !== "pending") return status;
    if (yesCount + noCount >= MIN_VOTES) {
        return settleAfterVote(yesCount, noCount);
    }
    return toMillis(expiresAt) <= now ? "undecided" : "pending";
}

function settleAfterVote(yesCount, noCount) {
    if (yesCount + noCount < MIN_VOTES) return "pending";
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
    const priceCents = priceToCents(input.price);

    if (charLength(productName) < 2 || charLength(productName) > MAX_PRODUCT_NAME) {
        throw new ApiError("INVALID_PRODUCT", "商品名称需为 2～40 个字符");
    }
    if (charLength(reason) < 5 || charLength(reason) > MAX_REASON) {
        throw new ApiError("INVALID_REASON", "购买理由需为 5～120 个字符");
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
    MAX_PRODUCT_NAME,
    MAX_REASON,
    MIN_VOTES,
    REQUEST_TTL_MS,
    charLength,
    createShareToken,
    deriveStatus,
    formatPrice,
    hashShareToken,
    normalizeCreateInput,
    normalizeVoteInput,
    priceToCents,
    requestDocId,
    settleAfterVote,
    startOfBeijingDay,
    summarizeVoteTags,
    toMillis,
    voteDocId,
};
