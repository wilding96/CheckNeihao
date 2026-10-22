const {
    ApiError,
    MIN_VOTES,
    REQUEST_TTL_MS,
    createShareToken,
    deriveStatus,
    formatPrice,
    hashShareToken,
    normalizeCreateInput,
    normalizeVoteInput,
    requestDocId,
    settleAfterVote,
    startOfBeijingDay,
    summarizeVoteTags,
    toMillis,
    voteDocId,
} = require("./domain");
const { assertSafeText } = require("./security");

const REQUESTS = "spend_requests";
const VOTES = "spend_votes";

function isNotFound(error) {
    const text = `${error?.errCode ?? ""} ${error?.message ?? ""}`;
    return (
        error?.errCode === -1 ||
        text.includes("DOCUMENT_NOT_EXIST") ||
        text.includes("not exist")
    );
}

function isTransactionConflict(error) {
    const text = `${error?.errCode ?? ""} ${error?.message ?? ""}`;
    return (
        text.includes("TRANSACTION_CONFLICT") ||
        text.includes("transaction conflict")
    );
}

async function getOptional(collection, id) {
    try {
        const result = await collection.doc(id).get();
        return result?.data || null;
    } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
    }
}

function assertShareToken(token) {
    const value = String(token || "");
    if (!/^[a-f0-9]{48}$/.test(value)) {
        throw new ApiError("INVALID_LINK", "链接无效或已失效");
    }
    return value;
}

function publicRequest(doc, ctx, options = {}) {
    const myVote = options.myVote || null;
    const status = deriveStatus(
        doc.status,
        Number(doc.yesCount || 0),
        Number(doc.noCount || 0),
        doc.expiresAt,
    );
    const isOwner = doc.ownerOpenid === ctx.openid;
    return {
        id: doc._id,
        productName: doc.productName,
        priceCents: Number(doc.priceCents || 0),
        priceLabel: formatPrice(doc.priceCents),
        reason: doc.reason,
        alternative: doc.alternative || "",
        status,
        yesCount: Number(doc.yesCount || 0),
        noCount: Number(doc.noCount || 0),
        minVotes: Number(doc.minVotes || MIN_VOTES),
        expiresAtMs: toMillis(doc.expiresAt),
        createdAtMs: toMillis(doc.createdAt),
        isOwner,
        myVote: myVote?.vote || null,
        tagSummary: options.tagSummary || [],
        canVote: !isOwner && status === "pending" && !myVote,
        ...(options.shareToken ? { shareToken: options.shareToken } : {}),
    };
}

async function findMyVote(ctx, requestId) {
    const collection = ctx.db.collection(VOTES);
    return getOptional(collection, voteDocId(requestId, ctx.openid));
}

async function create(ctx, data) {
    const input = normalizeCreateInput(data);
    const now = Date.now();
    const requests = ctx.db.collection(REQUESTS);
    const requestId = requestDocId(ctx.openid, input.clientRequestId);
    const existing = await getOptional(requests, requestId);
    if (existing) {
        return {
            request: publicRequest(existing, ctx),
            shareToken: null,
        };
    }

    const [activeResult, todayResult] = await Promise.all([
        requests
            .where({
                ownerOpenid: ctx.openid,
                status: "pending",
                expiresAt: ctx._.gt(new Date(now)),
            })
            .count(),
        requests
            .where({
                ownerOpenid: ctx.openid,
                createdAt: ctx._.gte(startOfBeijingDay(now)),
            })
            .count(),
    ]);

    if (activeResult.total >= 3) {
        throw new ApiError("ACTIVE_LIMIT", "同时最多放 3 条冲动进观察舱");
    }
    if (todayResult.total >= 10) {
        throw new ApiError("DAILY_LIMIT", "今天放进观察舱的次数已经到上限");
    }

    await assertSafeText(
        ctx.cloud,
        ctx.openid,
        [input.productName, input.reason, input.alternative]
            .filter(Boolean)
            .join("\n"),
    );

    const shareToken = createShareToken();
    const doc = {
        ownerOpenid: ctx.openid,
        clientRequestId: input.clientRequestId,
        productName: input.productName,
        priceCents: input.priceCents,
        reason: input.reason,
        alternative: input.alternative,
        shareTokenHash: hashShareToken(shareToken),
        status: "pending",
        yesCount: 0,
        noCount: 0,
        minVotes: MIN_VOTES,
        expiresAt: new Date(now + REQUEST_TTL_MS),
        createdAt: new Date(now),
        updatedAt: new Date(now),
    };

    try {
        await requests.doc(requestId).set({ data: doc });
    } catch (error) {
        const raced = await getOptional(requests, requestId);
        if (raced) {
            return {
                request: publicRequest(raced, ctx),
                shareToken: null,
            };
        }
        throw error;
    }

    return {
        request: publicRequest({ _id: requestId, ...doc }, ctx, {
            shareToken,
        }),
        shareToken,
    };
}

async function listMine(ctx) {
    const result = await ctx.db
        .collection(REQUESTS)
        .where({ ownerOpenid: ctx.openid })
        .orderBy("createdAt", "desc")
        .limit(50)
        .get();

    return {
        requests: result.data.map((doc) => publicRequest(doc, ctx)),
    };
}

async function detail(ctx, data) {
    const requests = ctx.db.collection(REQUESTS);
    let doc = null;

    if (data.token) {
        const token = assertShareToken(data.token);
        const result = await requests
            .where({ shareTokenHash: hashShareToken(token) })
            .limit(1)
            .get();
        doc = result.data[0] || null;
        if (!doc || doc.status === "revoked") {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
    } else {
        const requestId = String(data.requestId || "");
        if (!/^[a-f0-9]{32}$/.test(requestId)) {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
        doc = await getOptional(requests, requestId);
        if (!doc || doc.ownerOpenid !== ctx.openid) {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
    }

    const [myVote, votesResult] = await Promise.all([
        findMyVote(ctx, doc._id),
        ctx.db
            .collection(VOTES)
            .where({ requestId: doc._id })
            .limit(100)
            .get(),
    ]);
    return {
        request: publicRequest(doc, ctx, {
            myVote,
            tagSummary: summarizeVoteTags(votesResult.data),
        }),
    };
}

async function vote(ctx, data) {
    const token = assertShareToken(data.token);
    const voteInput = normalizeVoteInput(data);
    const tokenHash = hashShareToken(token);
    const lookup = await ctx.db
        .collection(REQUESTS)
        .where({ shareTokenHash: tokenHash })
        .limit(1)
        .get();
    const found = lookup.data[0];
    if (!found) {
        throw new ApiError("INVALID_LINK", "链接无效或已失效");
    }

    const requestId = found._id;
    const stableVoteId = voteDocId(requestId, ctx.openid);
    const transaction = await ctx.db.startTransaction();

    try {
        const requestResult = await transaction
            .collection(REQUESTS)
            .doc(requestId)
            .get();
        const current = requestResult.data;

        if (!current || current.shareTokenHash !== tokenHash) {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
        if (current.ownerOpenid === ctx.openid) {
            throw new ApiError("OWNER_CANNOT_VOTE", "自己的这次冲动，不能自己投票");
        }

        const currentStatus = deriveStatus(
            current.status,
            Number(current.yesCount || 0),
            Number(current.noCount || 0),
            current.expiresAt,
        );
        if (currentStatus !== "pending") {
            throw new ApiError("VOTE_CLOSED", "这次观察已经结束");
        }

        const existingVote = await getOptional(
            transaction.collection(VOTES),
            stableVoteId,
        );
        if (existingVote) {
            throw new ApiError("ALREADY_VOTED", "你已经投过票了");
        }

        const yesCount =
            Number(current.yesCount || 0) + (voteInput.vote === "yes" ? 1 : 0);
        const noCount =
            Number(current.noCount || 0) + (voteInput.vote === "no" ? 1 : 0);
        const nextStatus = settleAfterVote(yesCount, noCount);
        const now = new Date();

        await transaction.collection(VOTES).doc(stableVoteId).set({
            data: {
                requestId,
                voterOpenid: ctx.openid,
                vote: voteInput.vote,
                reasonTag: voteInput.reasonTag || "",
                createdAt: now,
            },
        });
        await transaction.collection(REQUESTS).doc(requestId).update({
            data: {
                yesCount,
                noCount,
                status: nextStatus,
                updatedAt: now,
            },
        });
        await transaction.commit();

        const votesResult = await ctx.db
            .collection(VOTES)
            .where({ requestId })
            .limit(100)
            .get();
        return {
            request: publicRequest(
                {
                    ...current,
                    yesCount,
                    noCount,
                    status: nextStatus,
                    updatedAt: now,
                },
                ctx,
                {
                    myVote: {
                        vote: voteInput.vote,
                    },
                    tagSummary: summarizeVoteTags(votesResult.data),
                },
            ),
        };
    } catch (error) {
        await transaction.rollback();
        if (isTransactionConflict(error)) {
            throw new ApiError("RETRYABLE", "朋友的投票刚好在变化，请再试一次");
        }
        throw error;
    }
}

async function ownedRequest(ctx, requestId) {
    if (!/^[a-f0-9]{32}$/.test(String(requestId || ""))) {
        throw new ApiError("NOT_FOUND", "这条记录不存在");
    }
    const collection = ctx.db.collection(REQUESTS);
    const doc = await getOptional(collection, requestId);
    if (!doc || doc.ownerOpenid !== ctx.openid) {
        throw new ApiError("NOT_FOUND", "这条记录不存在");
    }
    return { collection, doc };
}

async function manage(ctx, action, data) {
    const requestId = String(data.requestId || "");
    const { collection, doc } = await ownedRequest(ctx, requestId);

    if (action === "refreshToken") {
        if (doc.status === "revoked") {
            throw new ApiError("REQUEST_CLOSED", "这条记录已经拿回去了");
        }
        const shareToken = createShareToken();
        await collection.doc(requestId).update({
            data: {
                shareTokenHash: hashShareToken(shareToken),
                updatedAt: new Date(),
            },
        });
        return { shareToken };
    }

    if (action === "revoke") {
        const status = deriveStatus(
            doc.status,
            Number(doc.yesCount || 0),
            Number(doc.noCount || 0),
            doc.expiresAt,
        );
        if (status !== "pending") {
            throw new ApiError("REQUEST_CLOSED", "这次观察已经结束");
        }
        await collection.doc(requestId).update({
            data: { status: "revoked", updatedAt: new Date() },
        });
        return { requestId };
    }

    if (action === "delete") {
        if (doc.status !== "revoked") {
            await collection.doc(requestId).update({
                data: { status: "revoked", updatedAt: new Date() },
            });
        }
        await ctx.db.collection(VOTES).where({ requestId }).remove();
        await collection.doc(requestId).remove();
        return { requestId };
    }

    throw new ApiError("INVALID_ACTION", "不支持的操作");
}

async function dispatch(ctx, action, data) {
    if (action === "create") return create(ctx, data);
    if (action === "listMine") return listMine(ctx);
    if (action === "detail") return detail(ctx, data);
    if (action === "vote") return vote(ctx, data);
    if (action === "revoke" || action === "refreshToken" || action === "delete") {
        return manage(ctx, action, data);
    }
    throw new ApiError("INVALID_ACTION", "不支持的操作");
}

module.exports = { dispatch };
