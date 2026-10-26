import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
    ApiError,
    anonymousAlias,
    deriveStatus,
    formatPrice,
    isPubliclyVisible,
    normalizeCreateInput,
    normalizeImageFileIds,
    normalizePublishOptions,
    normalizePublicAgreement,
    normalizeReportReason,
    normalizeStoredPublicCategory,
    normalizeVoteTarget,
    normalizeVoteInput,
    notificationResultLabel,
    priceToCents,
    reportDocId,
    resultSubscriptionDocId,
    settleAfterVote,
    shouldHidePublic,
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

test("不涉及金额的决定允许金额留空", () => {
    const result = normalizeCreateInput({
        productName: "要不要换工作",
        price: "",
        reason: "现在的工作长期消耗自己，想认真考虑离开",
        alternative: "先请假休息一周再做决定",
        clientRequestId: "req_no_price",
    });
    assert.equal(result.priceCents, 0);
});

test("图片最多三张且必须属于当前提交", () => {
    const clientRequestId = "req_images_123";
    const valid = [
        `cloud://env.1/spend-images/${clientRequestId}/1.jpg`,
        `cloud://env.1/spend-images/${clientRequestId}/2.jpg`,
        `cloud://env.1/spend-images/${clientRequestId}/3.jpg`,
    ];
    assert.deepEqual(normalizeImageFileIds(valid, clientRequestId), valid);
    assert.throws(
        () =>
            normalizeImageFileIds(
                [...valid, `cloud://env.1/spend-images/${clientRequestId}/4.jpg`],
                clientRequestId,
            ),
        /3 张/,
    );
    assert.throws(
        () =>
            normalizeImageFileIds(
                ["cloud://env.1/spend-images/other/1.jpg"],
                clientRequestId,
            ),
        /图片/,
    );
    assert.throws(
        () => normalizeImageFileIds([valid[0], valid[0]], clientRequestId),
        /重复/,
    );
});

test("公开发布必须确认规则，私密发布不要求", () => {
    assert.equal(normalizePublicAgreement({}), null);
    assert.throws(
        () =>
            normalizePublicAgreement({
                visibility: "public",
                agreementAccepted: false,
            }),
        /公开规则/,
    );
    assert.match(
        normalizePublicAgreement({
            visibility: "public",
            agreementAccepted: true,
        }),
        /^2026-10-24/,
    );
});

test("订阅结果文案和订阅记录稳定", () => {
    assert.equal(notificationResultLabel("approved"), "成功");
    assert.equal(notificationResultLabel("rejected"), "未通过");
    assert.equal(notificationResultLabel("undecided"), "持平");
    assert.equal(
        resultSubscriptionDocId("request-a", "user-a"),
        resultSubscriptionDocId("request-a", "user-a"),
    );
    assert.notEqual(
        resultSubscriptionDocId("request-a", "user-a"),
        resultSubscriptionDocId("request-a", "user-b"),
    );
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

test("匿名代号稳定、可读且样本之间不共享", () => {
    const first = anonymousAlias("a".repeat(32));
    const second = anonymousAlias("b".repeat(32));

    assert.match(first, /^[2-9A-HJ-NP-Z]{6}$/);
    assert.equal(first, anonymousAlias("a".repeat(32)));
    assert.notEqual(first, second);
});

test("发布默认仅朋友可见，公开时必须选择有效分类", () => {
    assert.deepEqual(normalizePublishOptions({}), {
        visibility: "private",
        publicCategory: null,
    });
    assert.deepEqual(
        normalizePublishOptions({
            visibility: "public",
            publicCategory: "life",
        }),
        {
            visibility: "public",
            publicCategory: "life",
        },
    );
    assert.throws(
        () =>
            normalizePublishOptions({
                visibility: "public",
                publicCategory: "unknown",
            }),
        /分类/,
    );
});

test("只有审核通过的公开样本进入听劝大厅", () => {
    assert.equal(
        isPubliclyVisible({
            visibility: "public",
            moderationStatus: "approved",
            status: "pending",
        }),
        true,
    );
    assert.equal(
        isPubliclyVisible({
            visibility: "private",
            moderationStatus: "approved",
            status: "pending",
        }),
        false,
    );
    assert.equal(
        isPubliclyVisible({
            visibility: "public",
            moderationStatus: "hidden",
            status: "pending",
        }),
        false,
    );
});

test("公开样本累计三次举报后自动隐藏", () => {
    assert.equal(shouldHidePublic(2), false);
    assert.equal(shouldHidePublic(3), true);
});

test("同一用户对同一样本只能产生一条举报记录", () => {
    assert.equal(
        reportDocId("request-a", "user-a"),
        reportDocId("request-a", "user-a"),
    );
    assert.notEqual(
        reportDocId("request-a", "user-a"),
        reportDocId("request-a", "user-b"),
    );
});

test("公开举报只接受预设原因", () => {
    assert.equal(normalizeReportReason({ reason: "privacy" }), "privacy");
    assert.equal(normalizeReportReason({ reason: "spam" }), "spam");
    assert.throws(
        () => normalizeReportReason({ reason: "custom text" }),
        /举报原因/,
    );
});

test("投票目标支持默认三票、十票和不限票数", () => {
    assert.equal(normalizeVoteTarget({}), 3);
    assert.equal(normalizeVoteTarget({ minVotes: 10 }), 10);
    assert.equal(normalizeVoteTarget({ minVotes: 0 }), 0);
    assert.throws(() => normalizeVoteTarget({ minVotes: 2 }), /票数/);
});

test("旧公开分类会映射到新的通用分类", () => {
    assert.equal(normalizeStoredPublicCategory("digital"), "consumption");
    assert.equal(normalizeStoredPublicCategory("fashion"), "consumption");
    assert.equal(normalizeStoredPublicCategory("food"), "life");
    assert.equal(normalizeStoredPublicCategory("unknown"), "other");
});

test("十票样本达到目标后才结算", () => {
    assert.equal(settleAfterVote(9, 0, 10), "pending");
    assert.equal(settleAfterVote(10, 0, 10), "approved");
});

test("不限票数样本到期后按多数意见结算", () => {
    const now = Date.now();
    assert.equal(
        deriveStatus("pending", 4, 2, now - 1, now, 0),
        "approved",
    );
    assert.equal(
        deriveStatus("pending", 2, 4, now - 1, now, 0),
        "rejected",
    );
    assert.equal(
        deriveStatus("pending", 3, 3, now - 1, now, 0),
        "undecided",
    );
});
