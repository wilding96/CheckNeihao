import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
    ApiError,
    deriveStatus,
    formatPrice,
    normalizeCreateInput,
    normalizeVoteInput,
    priceToCents,
    settleAfterVote,
    summarizeVoteTags,
    voteDocId,
} = require("../cloudfunctions/spendApi/domain.js");

test("三票通过后结算为 approved", () => {
    assert.equal(settleAfterVote(2, 1), "approved");
});

test("三票驳回后结算为 rejected", () => {
    assert.equal(settleAfterVote(1, 2), "rejected");
});

test("不足三票时保持 pending", () => {
    assert.equal(settleAfterVote(1, 1), "pending");
});

test("已过期且不足三票时派生为 undecided", () => {
    assert.equal(
        deriveStatus("pending", 1, 1, Date.now() - 1, Date.now()),
        "undecided",
    );
});

test("已结算状态不会被读取时改写", () => {
    assert.equal(
        deriveStatus("approved", 2, 1, Date.now() - 1, Date.now()),
        "approved",
    );
});

test("价格按整数分换算且不经过浮点乘法", () => {
    assert.equal(priceToCents("15"), 1500);
    assert.equal(priceToCents("15.8"), 1580);
    assert.equal(priceToCents("15.08"), 1508);
    assert.equal(priceToCents("99999.99"), 9999999);
});

test("非法价格被拒绝", () => {
    assert.throws(() => priceToCents("0"), /价格/);
    assert.throws(() => priceToCents("12.345"), /价格/);
    assert.throws(() => priceToCents("100000"), /价格/);
});

test("创建参数会去除首尾空白并校验长度", () => {
    const result = normalizeCreateInput({
        productName: "  杨枝甘露  ",
        price: "15",
        reason: "  今天加班太累，想喝点甜的  ",
        alternative: "  回家泡茶  ",
        clientRequestId: "req_12345678",
    });

    assert.equal(result.productName, "杨枝甘露");
    assert.equal(result.priceCents, 1500);
    assert.equal(result.reason, "今天加班太累，想喝点甜的");
    assert.equal(result.alternative, "回家泡茶");
});

test("缺少购买理由时拒绝创建", () => {
    assert.throws(
        () =>
            normalizeCreateInput({
                productName: "耳机",
                price: "399",
                reason: "",
                alternative: "",
                clientRequestId: "req_12345678",
            }),
        /理由/,
    );
});

test("投票只接受 yes/no 和预设标签", () => {
    assert.deepEqual(normalizeVoteInput({ vote: "yes", reasonTag: "support" }), {
        vote: "yes",
        reasonTag: "support",
    });
    assert.throws(() => normalizeVoteInput({ vote: "maybe" }), ApiError);
    assert.throws(
        () => normalizeVoteInput({ vote: "no", reasonTag: "custom text" }),
        ApiError,
    );
});

test("同一申请与用户生成稳定投票 ID", () => {
    assert.equal(voteDocId("request-a", "user-a"), voteDocId("request-a", "user-a"));
    assert.notEqual(voteDocId("request-a", "user-a"), voteDocId("request-a", "user-b"));
});

test("金额格式化保留两位小数", () => {
    assert.equal(formatPrice(1500), "15.00");
    assert.equal(formatPrice(1508), "15.08");
});

test("审批标签按数量汇总并忽略空标签", () => {
    assert.deepEqual(
        summarizeVoteTags([
            { reasonTag: "alternative" },
            { reasonTag: "support" },
            { reasonTag: "alternative" },
            { reasonTag: "" },
        ]),
        [
            { tag: "alternative", count: 2 },
            { tag: "support", count: 1 },
        ],
    );
});

test("数量相同时审批标签按预设顺序汇总", () => {
    assert.deepEqual(
        summarizeVoteTags([
            { reasonTag: "support" },
            { reasonTag: "expensive" },
            { reasonTag: "needless" },
        ]),
        [
            { tag: "needless", count: 1 },
            { tag: "expensive", count: 1 },
            { tag: "support", count: 1 },
        ],
    );
});
