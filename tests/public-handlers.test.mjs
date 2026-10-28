import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { dispatch } = require("../cloudfunctions/spendApi/handlers.js");
const {
    hashShareToken,
    voteDocId,
} = require("../cloudfunctions/spendApi/domain.js");

function createCommand() {
    return {
        gt: (value) => ({ op: "gt", value }),
        gte: (value) => ({ op: "gte", value }),
        in: (value) => ({ op: "in", value }),
    };
}

function matches(doc, condition) {
    return Object.entries(condition).every(([key, expected]) => {
        const value = doc[key];
        if (!expected || typeof expected !== "object" || !expected.op) {
            return value === expected;
        }
        const expectedMs =
            expected.value instanceof Date
                ? expected.value.getTime()
                : expected.value;
        const actualMs = value instanceof Date ? value.getTime() : value;
        if (expected.op === "gt") return actualMs > expectedMs;
        if (expected.op === "gte") return actualMs >= expectedMs;
        if (expected.op === "in") return expected.value.includes(value);
        return false;
    });
}

function createFakeDb(seed = {}) {
    const collections = new Map(
        Object.entries(seed).map(([name, docs]) => [
            name,
            new Map(
                docs.map((doc) => [
                    doc._id,
                    structuredClone(doc),
                ]),
            ),
        ]),
    );

    const getCollectionMap = (name) => {
        if (!collections.has(name)) collections.set(name, new Map());
        return collections.get(name);
    };

    const makeCollection = (name, options = {}) => ({
        where(condition) {
            return makeCollection(name, { ...options, condition });
        },
        orderBy(field, direction) {
            return makeCollection(name, {
                ...options,
                order: { field, direction },
            });
        },
        limit(limit) {
            return makeCollection(name, { ...options, limit });
        },
        async get() {
            let docs = Array.from(getCollectionMap(name).values()).map(
                (doc) => structuredClone(doc),
            );
            if (options.condition) {
                docs = docs.filter((doc) =>
                    matches(doc, options.condition),
                );
            }
            if (options.order) {
                const multiplier = options.order.direction === "desc" ? -1 : 1;
                docs.sort((left, right) => {
                    const a = left[options.order.field]?.getTime?.() ?? 0;
                    const b = right[options.order.field]?.getTime?.() ?? 0;
                    return (a - b) * multiplier;
                });
            }
            return {
                data: docs.slice(0, options.limit || docs.length),
            };
        },
        async count() {
            const result = await this.get();
            return { total: result.data.length };
        },
        doc(id) {
            return {
                async get() {
                    const doc = getCollectionMap(name).get(id);
                    if (!doc) {
                        throw Object.assign(new Error("DOCUMENT_NOT_EXIST"), {
                            errCode: -1,
                        });
                    }
                    return { data: structuredClone(doc) };
                },
                async set({ data }) {
                    getCollectionMap(name).set(
                        id,
                        structuredClone({ _id: id, ...data }),
                    );
                },
                async update({ data }) {
                    const current = getCollectionMap(name).get(id);
                    if (!current) {
                        throw Object.assign(new Error("DOCUMENT_NOT_EXIST"), {
                            errCode: -1,
                        });
                    }
                    getCollectionMap(name).set(
                        id,
                        structuredClone({ ...current, ...data }),
                    );
                },
                async remove() {
                    getCollectionMap(name).delete(id);
                },
            };
        },
    });

    const db = {
        collection: (name) => makeCollection(name),
        command: createCommand(),
        async startTransaction() {
            return {
                collection: (name) => makeCollection(name),
                async commit() {},
                async rollback() {},
            };
        },
    };
    return { db, collections };
}

function requestDoc(overrides = {}) {
    const now = Date.now();
    return {
        _id: "a".repeat(32),
        ownerOpenid: "owner-a",
        clientRequestId: "req_12345678",
        productName: "机械键盘",
        priceCents: 49900,
        reason: "旧键盘有点吵，想换一个安静的",
        alternative: "先用键帽垫减少声音",
        shareTokenHash: "token-hash",
        visibility: "public",
        publicCategory: "life",
        minVotes: 10,
        moderationStatus: "approved",
        reportCount: 0,
        publishedAt: new Date(now - 60 * 60 * 1000),
        status: "pending",
        yesCount: 0,
        noCount: 0,
        minVotes: 3,
        expiresAt: new Date(now + 24 * 60 * 60 * 1000),
        createdAt: new Date(now - 60 * 60 * 1000),
        updatedAt: new Date(now - 60 * 60 * 1000),
        ...overrides,
    };
}

function context(db, openid = "viewer-a") {
    return {
        db,
        _: db.command,
        openid,
        cloud: {},
    };
}

test("公开列表只返回审核通过且未撤回的样本", async () => {
    const visible = requestDoc();
    const hidden = requestDoc({
        _id: "b".repeat(32),
        moderationStatus: "hidden",
    });
    const privateDoc = requestDoc({
        _id: "c".repeat(32),
        visibility: "private",
    });
    const revoked = requestDoc({
        _id: "d".repeat(32),
        status: "revoked",
    });
    const expired = requestDoc({
        _id: "e".repeat(32),
        createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() - 60 * 60 * 1000),
    });
    const { db } = createFakeDb({
        spend_requests: [visible, hidden, privateDoc, revoked, expired],
        spend_votes: [
            {
                _id: "vote-a",
                requestId: visible._id,
                voterOpenid: "viewer-a",
                vote: "no",
                reasonTag: "expensive",
            },
        ],
    });

    const result = await dispatch(context(db), "listPublic", {});
    assert.equal(result.requests.length, 1);
    assert.equal(result.requests[0].productName, "机械键盘");
    assert.match(result.requests[0].anonymousAlias, /^[2-9A-HJ-NP-Z]{6}$/);
    assert.equal(result.requests[0].myVote, "no");
    assert.deepEqual(result.requests[0].tagSummary, [
        { tag: "expensive", count: 1 },
    ]);
});

test("公开发布会保存听劝大厅字段和匿名代号", async () => {
    const { db, collections } = createFakeDb({
        spend_requests: [],
        spend_votes: [],
    });
    const ctx = context(db);
    ctx.cloud = {
        openapi: {
            security: {
                msgSecCheck: async () => ({
                    result: { suggest: "pass" },
                }),
            },
        },
    };

    const result = await dispatch(ctx, "create", {
        productName: "机械键盘",
        price: "499",
        reason: "旧键盘有点吵，想换一个安静的",
        alternative: "先用键帽垫减少声音",
        clientRequestId: "req_public_123",
        visibility: "public",
        publicCategory: "life",
        minVotes: 10,
        agreementAccepted: true,
    });

    assert.equal(result.request.visibility, "public");
    assert.equal(result.request.publicCategory, "life");
    assert.match(result.request.anonymousAlias, /^[2-9A-HJ-NP-Z]{6}$/);
    const stored = Array.from(collections.get("spend_requests").values())[0];
    assert.equal(stored.visibility, "public");
    assert.equal(stored.moderationStatus, "approved");
    assert.equal(stored.reportCount, 0);
    assert.equal(stored.minVotes, 10);
});

test("带图发布在图片检测通过后保存图片", async () => {
    const { db, collections } = createFakeDb({
        spend_requests: [],
        spend_votes: [],
    });
    const ctx = context(db);
    let checked = 0;
    ctx.cloud = {
        downloadFile: async () => ({ fileContent: Buffer.from("image") }),
        deleteFile: async () => ({}),
        openapi: {
            security: {
                msgSecCheck: async () => ({ result: { suggest: "pass" } }),
                imgSecCheck: async () => {
                    checked += 1;
                    return { errCode: 0 };
                },
            },
        },
    };
    const clientRequestId = "req_public_images";
    const images = [
        `cloud://env.1/spend-images/${clientRequestId}/1.jpg`,
        `cloud://env.1/spend-images/${clientRequestId}/2.jpg`,
    ];
    const result = await dispatch(ctx, "create", {
        productName: "要不要去旅行",
        price: "",
        reason: "想放松一下，但担心工作和预算",
        alternative: "先安排一个周末短途",
        clientRequestId,
        visibility: "public",
        publicCategory: "life",
        minVotes: 3,
        agreementAccepted: true,
        images,
    });
    assert.equal(checked, 2);
    assert.deepEqual(
        result.request.images.map((image) => image.fileId),
        images,
    );
    const stored = Array.from(collections.get("spend_requests").values())[0];
    assert.equal(stored.imageReviewStatus, "approved");
    assert.equal(stored.images.length, 2);
});

test("分享详情返回图片临时访问地址", async () => {
    const image = {
        fileId: "cloud://env.1/spend-images/req_shared/1.jpg",
        order: 0,
    };
    const tempFileURL = "https://example.com/spend-images/req_shared/1.jpg";
    const { db } = createFakeDb({
        spend_requests: [requestDoc({ images: [image] })],
        spend_votes: [],
    });
    const ctx = context(db);
    let requestedFileIds = [];
    ctx.cloud = {
        getTempFileURL: async ({ fileList }) => {
            requestedFileIds = fileList;
            return {
                fileList: [
                    {
                        fileID: image.fileId,
                        tempFileURL,
                        status: 0,
                    },
                ],
            };
        },
    };

    const result = await dispatch(ctx, "publicDetail", {
        requestId: "a".repeat(32),
    });

    assert.deepEqual(requestedFileIds, [image.fileId]);
    assert.equal(result.request.images[0].fileId, image.fileId);
    assert.equal(result.request.images[0].url, tempFileURL);
});

test("临时地址生成失败时保留图片原始标识", async () => {
    const image = {
        fileId: "cloud://env.1/spend-images/req_fallback/1.jpg",
        order: 0,
    };
    const { db } = createFakeDb({
        spend_requests: [requestDoc({ images: [image] })],
        spend_votes: [],
    });
    const ctx = context(db);
    ctx.cloud = {
        getTempFileURL: async () => {
            throw Object.assign(new Error("temporary unavailable"), {
                errCode: -1,
            });
        },
    };

    const result = await dispatch(ctx, "publicDetail", {
        requestId: "a".repeat(32),
    });

    assert.deepEqual(result.request.images, [image]);
});

test("未确认公开规则时禁止公开发布", async () => {
    const { db } = createFakeDb({
        spend_requests: [],
        spend_votes: [],
    });
    const ctx = context(db);
    ctx.cloud = {
        openapi: {
            security: {
                msgSecCheck: async () => ({
                    result: { suggest: "pass" },
                }),
            },
        },
    };
    await assert.rejects(
        dispatch(ctx, "create", {
            productName: "要不要换工作",
            price: "",
            reason: "现在的工作长期消耗自己",
            alternative: "先请假休息一周",
            clientRequestId: "req_no_agreement",
            visibility: "public",
            publicCategory: "work",
        }),
        /公开规则/,
    );
});

test("发起人可以删除单张图片", async () => {
    const image = {
        fileId: "cloud://env.1/spend-images/req_old/1.jpg",
        order: 0,
    };
    const { db, collections } = createFakeDb({
        spend_requests: [requestDoc({ images: [image] })],
    });
    const ctx = context(db, "owner-a");
    ctx.cloud = {
        deleteFile: async ({ fileList }) => {
            assert.deepEqual(fileList, [image.fileId]);
        },
    };

    const result = await dispatch(ctx, "removeImage", {
        requestId: "a".repeat(32),
        fileId: image.fileId,
    });
    assert.equal(result.request.images.length, 0);
    assert.equal(
        collections.get("spend_requests").get("a".repeat(32)).images.length,
        0,
    );
});

test("金额留空时各公开分类都能正常发布", async () => {
    for (const publicCategory of [
        "life",
        "relationship",
        "work",
        "study",
        "consumption",
        "other",
    ]) {
        const { db } = createFakeDb({
            spend_requests: [],
            spend_votes: [],
        });
        const ctx = context(db);
        ctx.cloud = {
            openapi: {
                security: {
                    msgSecCheck: async () => ({
                        result: { suggest: "pass" },
                    }),
                },
            },
        };

        const result = await dispatch(ctx, "create", {
            productName: "要不要换个方向",
            price: "",
            reason: "最近一直在想这件事，希望听听大家的意见",
            alternative: "先找朋友聊聊再做决定",
            clientRequestId: `req_blank_${publicCategory}`,
            visibility: "public",
            publicCategory,
            agreementAccepted: true,
            minVotes: 3,
        });

        assert.equal(result.request.priceCents, 0);
        assert.equal(result.request.publicCategory, publicCategory);
    }
});

test("匿名用户可以公开投票且发起人身份不会返回", async () => {
    const { db, collections } = createFakeDb({
        spend_requests: [requestDoc()],
        spend_votes: [],
    });

    const result = await dispatch(context(db), "publicVote", {
        requestId: "a".repeat(32),
        vote: "yes",
        reasonTag: "support",
    });
    assert.equal(result.request.yesCount, 1);
    assert.equal(result.request.myVote, "yes");
    assert.equal(result.request.isOwner, false);
    assert.equal(collections.get("spend_votes").size, 1);
});

test("不限票数样本投票后仍保持待定直到到期", async () => {
    const { db, collections } = createFakeDb({
        spend_requests: [requestDoc({ minVotes: 0 })],
        spend_votes: [],
    });

    const result = await dispatch(context(db), "publicVote", {
        requestId: "a".repeat(32),
        vote: "yes",
        reasonTag: "support",
    });

    assert.equal(result.request.status, "pending");
    assert.equal(
        collections.get("spend_requests").get("a".repeat(32)).status,
        "pending",
    );
});

test("订阅结果后达到目标票数会发送一次结果通知", async () => {
    const { db, collections } = createFakeDb({
        spend_requests: [requestDoc({ yesCount: 2 })],
        spend_votes: [],
        spend_result_subscriptions: [],
    });
    await dispatch(context(db, "owner-a"), "registerResultSubscription", {
        requestId: "a".repeat(32),
    });

    const messages = [];
    const voterCtx = context(db, "voter-final");
    voterCtx.cloud = {
        openapi: {
            subscribeMessage: {
                send: async (payload) => {
                    messages.push(payload);
                },
            },
        },
    };
    await dispatch(voterCtx, "publicVote", {
        requestId: "a".repeat(32),
        vote: "yes",
        reasonTag: "support",
    });

    assert.equal(messages.length, 1);
    assert.equal(
        messages[0].templateId,
        "pXoKRLcVaWHDOE9PJnQ1-K-l6rhw0Dog3oiqVMSu3fU",
    );
    assert.equal(messages[0].data.thing1.value, "机械键盘");
    assert.equal(messages[0].data.thing3.value, "成功");
    assert.match(messages[0].data.thing4.value, /3人/);
    assert.equal(collections.get("spend_result_subscriptions").size, 1);
    assert.ok(
        Array.from(collections.get("spend_result_subscriptions").values())[0]
            .sentAt,
    );
});

test("投票者完成投票后也可以订阅结果", async () => {
    const token = "a".repeat(48);
    const { db, collections } = createFakeDb({
        spend_requests: [
            requestDoc({ shareTokenHash: hashShareToken(token) }),
        ],
        spend_votes: [
            {
                _id: voteDocId("a".repeat(32), "viewer-a"),
                requestId: "a".repeat(32),
                voterOpenid: "viewer-a",
                vote: "no",
                reasonTag: "support",
            },
        ],
        spend_result_subscriptions: [],
    });

    await dispatch(context(db, "viewer-a"), "registerResultSubscription", {
        requestId: "a".repeat(32),
        token,
    });
    const subscription = Array.from(
        collections.get("spend_result_subscriptions").values(),
    )[0];
    assert.equal(subscription.ownerOpenid, "viewer-a");
    assert.match(subscription.entrancePage, /token=/);
});

test("最后一票完成后投票者仍能订阅并收到结果", async () => {
    const token = "b".repeat(48);
    const requestId = "a".repeat(32);
    const { db } = createFakeDb({
        spend_requests: [
            requestDoc({
                yesCount: 3,
                noCount: 0,
                status: "approved",
                shareTokenHash: hashShareToken(token),
            }),
        ],
        spend_votes: [
            {
                _id: voteDocId(requestId, "voter-final"),
                requestId,
                voterOpenid: "voter-final",
                vote: "yes",
                reasonTag: "support",
            },
        ],
        spend_result_subscriptions: [],
    });
    const messages = [];
    const ctx = context(db, "voter-final");
    ctx.cloud = {
        openapi: {
            subscribeMessage: {
                send: async (payload) => {
                    messages.push(payload);
                },
            },
        },
    };

    await dispatch(ctx, "registerResultSubscription", {
        requestId,
        token,
    });
    assert.equal(messages.length, 1);
    assert.equal(messages[0].touser, "voter-final");
});

test("同一样本结算时发起人和投票者都收到通知", async () => {
    const token = "c".repeat(48);
    const requestId = "a".repeat(32);
    const { db } = createFakeDb({
        spend_requests: [
            requestDoc({
                yesCount: 1,
                noCount: 0,
                minVotes: 2,
                shareTokenHash: hashShareToken(token),
            }),
        ],
        spend_votes: [
            {
                _id: voteDocId(requestId, "voter-a"),
                requestId,
                voterOpenid: "voter-a",
                vote: "yes",
                reasonTag: "support",
            },
        ],
        spend_result_subscriptions: [],
    });
    await dispatch(context(db, "owner-a"), "registerResultSubscription", {
        requestId,
    });
    await dispatch(context(db, "voter-a"), "registerResultSubscription", {
        requestId,
        token,
    });

    const messages = [];
    const finalVoter = context(db, "voter-b");
    finalVoter.cloud = {
        openapi: {
            subscribeMessage: {
                send: async (payload) => {
                    messages.push(payload);
                },
            },
        },
    };
    await dispatch(finalVoter, "publicVote", {
        requestId,
        vote: "yes",
        reasonTag: "support",
    });

    assert.deepEqual(
        messages.map((message) => message.touser).sort(),
        ["owner-a", "voter-a"],
    );
});

test("发起人可以提前结束并保留结果链接", async () => {
    const token = "b".repeat(48);
    const { db, collections } = createFakeDb({
        spend_requests: [
            requestDoc({
                yesCount: 1,
                noCount: 1,
                shareTokenHash: hashShareToken(token),
            }),
        ],
        spend_votes: [],
        spend_result_subscriptions: [],
    });
    const result = await dispatch(context(db, "owner-a"), "endEarly", {
        requestId: "a".repeat(32),
    });
    assert.equal(result.request.status, "undecided");
    assert.equal(
        collections.get("spend_requests").get("a".repeat(32)).endedReason,
        "manual",
    );
});

test("第三次公开举报会把样本自动隐藏", async () => {
    const { db, collections } = createFakeDb({
        spend_requests: [requestDoc({ reportCount: 2 })],
        spend_reports: [],
    });

    const result = await dispatch(context(db, "reporter-c"), "reportPublic", {
        requestId: "a".repeat(32),
        reason: "spam",
    });
    assert.equal(result.reportCount, 3);
    assert.equal(result.hidden, true);
    assert.equal(
        collections.get("spend_requests").get("a".repeat(32)).moderationStatus,
        "hidden",
    );
    assert.equal(collections.get("spend_reports").size, 1);
});
