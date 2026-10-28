const {
    ApiError,
    MIN_VOTES,
    PUBLIC_CATEGORIES,
    REQUEST_TTL_MS,
    anonymousAlias,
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
    normalizeVoteTarget,
    notificationResultLabel,
    reportDocId,
    requestDocId,
    resultSubscriptionDocId,
    settleAfterVote,
    shouldHidePublic,
    startOfBeijingDay,
    summarizeVoteTags,
    toMillis,
    voteDocId,
} = require("./domain");
const { assertSafeImages, assertSafeText } = require("./security");

const REQUESTS = "spend_requests";
const VOTES = "spend_votes";
const REPORTS = "spend_reports";
const RESULT_SUBSCRIPTIONS = "spend_result_subscriptions";
const RESULT_TEMPLATE_ID = "pXoKRLcVaWHDOE9PJnQ1-K-l6rhw0Dog3oiqVMSu3fU";
const TEMP_URL_BATCH_SIZE = 50;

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

function truncateThing(value, maxLength = 20) {
    return Array.from(String(value || "")).slice(0, maxLength).join("");
}

async function sendResultNotificationIfReady(
    ctx,
    requestId,
    doc,
    status,
) {
    if (status === "pending" || status === "revoked") return;
    const result = await ctx.db
        .collection(RESULT_SUBSCRIPTIONS)
        .where({ requestId })
        .limit(100)
        .get();
    const subscriptions = result.data.filter((item) => !item.sentAt);
    if (subscriptions.length === 0) return;
    const totalVotes =
        Number(doc.yesCount || 0) + Number(doc.noCount || 0);
    for (const subscription of subscriptions) {
        const page =
            subscription.entrancePage ||
            (doc.visibility === "public"
                ? `/pages/spend-public/index?requestId=${requestId}`
                : `/pages/spend-detail/index?requestId=${requestId}`);
        try {
            await ctx.cloud.openapi.subscribeMessage.send({
                touser:
                    subscription.subscriberOpenid ||
                    subscription.ownerOpenid,
                templateId: RESULT_TEMPLATE_ID,
                page,
                data: {
                    thing1: { value: truncateThing(doc.productName) },
                thing3: { value: notificationResultLabel(status) },
                thing4: {
                        value: truncateThing(
                            `共${totalVotes}人投票，点击查看结果`,
                        ),
                    },
                },
                miniprogramState: "formal",
                lang: "zh_CN",
            });
            await ctx.db
                .collection(RESULT_SUBSCRIPTIONS)
                .doc(subscription._id)
                .update({
                    data: {
                        sentAt: new Date(),
                        resultStatus: status,
                    },
                });
        } catch (error) {
            console.error(
                "[spendApi] send result notification",
                requestId,
                error?.errCode || "UNKNOWN",
            );
        }
    }
}

function imageFileId(image) {
    return typeof image === "string"
        ? image
        : String(image?.fileId || "");
}

async function imageUrlsByFileId(ctx, images) {
    const urls = new Map();
    if (
        images.length === 0 ||
        typeof ctx.cloud?.getTempFileURL !== "function"
    ) {
        return urls;
    }

    const fileIds = [
        ...new Set(images.map(imageFileId).filter(Boolean)),
    ];
    for (let index = 0; index < fileIds.length; index += TEMP_URL_BATCH_SIZE) {
        const fileList = fileIds.slice(
            index,
            index + TEMP_URL_BATCH_SIZE,
        );
        try {
            const result = await ctx.cloud.getTempFileURL({ fileList });
            for (const item of result?.fileList || []) {
                if (item?.fileID && item?.tempFileURL) {
                    urls.set(item.fileID, item.tempFileURL);
                }
            }
        } catch (error) {
            console.warn(
                "[spendApi] getTempFileURL",
                error?.errCode || "UNKNOWN",
            );
        }
    }
    return urls;
}

async function withTemporaryImageUrls(ctx, result) {
    const requestImages = Array.isArray(result?.request?.images)
        ? result.request.images
        : [];
    const listedImages = Array.isArray(result?.requests)
        ? result.requests.flatMap((request) =>
              Array.isArray(request?.images) ? request.images : [],
          )
        : [];
    const allImages = [...requestImages, ...listedImages];
    const urls = await imageUrlsByFileId(ctx, allImages);
    if (urls.size === 0) return result;

    const withUrls = (images) =>
        Array.isArray(images)
            ? images.map((image) => {
                  const url = urls.get(imageFileId(image));
                  return url ? { ...image, url } : image;
              })
            : [];

    if (result?.request) {
        return {
            ...result,
            request: {
                ...result.request,
                images: withUrls(result.request.images),
            },
        };
    }
    if (result?.requests) {
        return {
            ...result,
            requests: result.requests.map((request) => ({
                ...request,
                images: withUrls(request.images),
            })),
        };
    }
    return result;
}

function publicRequest(doc, ctx, options = {}) {
    const myVote = options.myVote || null;
    const minVotes =
        doc.minVotes === undefined || doc.minVotes === null
            ? MIN_VOTES
            : Number(doc.minVotes);
    const status = deriveStatus(
        doc.status,
        Number(doc.yesCount || 0),
        Number(doc.noCount || 0),
        doc.expiresAt,
        Date.now(),
        minVotes,
    );
    const isOwner = doc.ownerOpenid === ctx.openid;
    const isPublic = doc.visibility === "public";
    return {
        id: doc._id,
        visibility: isPublic ? "public" : "private",
        anonymousAlias: isPublic ? anonymousAlias(doc._id) : "",
        publicCategory: isPublic
            ? normalizeStoredPublicCategory(doc.publicCategory)
            : null,
        reportCount: isPublic ? Number(doc.reportCount || 0) : 0,
        images: Array.isArray(doc.images) ? doc.images : [],
        productName: doc.productName,
        priceCents: Number(doc.priceCents || 0),
        priceLabel: formatPrice(doc.priceCents),
        reason: doc.reason,
        alternative: doc.alternative || "",
        status,
        yesCount: Number(doc.yesCount || 0),
        noCount: Number(doc.noCount || 0),
        minVotes,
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
    const imageFileIds = normalizeImageFileIds(
        data.images,
        input.clientRequestId,
    );
    const publish = normalizePublishOptions(data);
    const agreementVersion = normalizePublicAgreement(data);
    const minVotes = normalizeVoteTarget(data);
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

    const publicTodayQuery =
        publish.visibility === "public"
            ? requests
                  .where({
                      ownerOpenid: ctx.openid,
                      visibility: "public",
                      createdAt: ctx._.gte(startOfBeijingDay(now)),
                  })
                  .count()
            : Promise.resolve({ total: 0 });
    const [activeResult, todayResult, publicTodayResult] = await Promise.all([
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
        publicTodayQuery,
    ]);

    if (activeResult.total >= 3) {
        throw new ApiError("ACTIVE_LIMIT", "同时最多放 3 条决定进观察舱");
    }
    if (todayResult.total >= 10) {
        throw new ApiError("DAILY_LIMIT", "今天放进观察舱的次数已经到上限");
    }
    if (publicTodayResult.total >= 2) {
        throw new ApiError("PUBLIC_DAILY_LIMIT", "今天最多公开发布 2 条");
    }

    try {
        await assertSafeText(
            ctx.cloud,
            ctx.openid,
            [input.productName, input.reason, input.alternative]
                .filter(Boolean)
                .join("\n"),
        );
        await assertSafeImages(ctx.cloud, imageFileIds);
    } catch (error) {
        if (imageFileIds.length > 0) {
            try {
                await ctx.cloud.deleteFile({ fileList: imageFileIds });
            } catch {
                // 清理失败不覆盖原始的内容检测错误
            }
        }
        throw error;
    }

    const shareToken = createShareToken();
    const doc = {
        ownerOpenid: ctx.openid,
        clientRequestId: input.clientRequestId,
        productName: input.productName,
        priceCents: input.priceCents,
        reason: input.reason,
        alternative: input.alternative,
        shareTokenHash: hashShareToken(shareToken),
        visibility: publish.visibility,
        publicCategory: publish.publicCategory,
        moderationStatus:
            publish.visibility === "public" ? "approved" : "private",
        reportCount: 0,
        agreementVersion,
        agreementAcceptedAt:
            publish.visibility === "public" ? new Date(now) : null,
        images: imageFileIds.map((fileId, order) => ({ fileId, order })),
        imageReviewStatus: imageFileIds.length > 0 ? "approved" : "none",
        publishedAt: publish.visibility === "public" ? new Date(now) : null,
        status: "pending",
        yesCount: 0,
        noCount: 0,
        minVotes,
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

async function listPublic(ctx, data = {}) {
    let category = "";
    if (data.publicCategory) {
        category = String(data.publicCategory);
        if (!PUBLIC_CATEGORIES.has(category)) {
            throw new ApiError("INVALID_PUBLIC_CATEGORY", "公开分类无效");
        }
    }

    const result = await ctx.db
        .collection(REQUESTS)
        .where({ moderationStatus: "approved" })
        .limit(100)
        .get();
    const docs = result.data
        .filter(isPubliclyVisible)
        .filter(
            (doc) => toMillis(doc.createdAt) > Date.now() - REQUEST_TTL_MS,
        )
        .filter(
            (doc) =>
                !category ||
                normalizeStoredPublicCategory(doc.publicCategory) === category,
        )
        .sort(
            (left, right) =>
                toMillis(right.createdAt) - toMillis(left.createdAt),
        )
        .slice(0, 30);
    if (docs.length === 0) return { requests: [] };

    const votesResult = await ctx.db
        .collection(VOTES)
        .where({ requestId: ctx._.in(docs.map((doc) => doc._id)) })
        .limit(1000)
        .get();
    const votesByRequest = new Map();
    for (const vote of votesResult.data) {
        const votes = votesByRequest.get(vote.requestId) || [];
        votes.push(vote);
        votesByRequest.set(vote.requestId, votes);
    }

    return {
        requests: docs.map((doc) => {
            const votes = votesByRequest.get(doc._id) || [];
            const myVote =
                votes.find((vote) => vote.voterOpenid === ctx.openid) || null;
            return publicRequest(doc, ctx, {
                myVote,
                tagSummary: summarizeVoteTags(votes),
            });
        }),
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

async function publicDetail(ctx, data) {
    const requestId = String(data.requestId || "");
    if (!/^[a-f0-9]{32}$/.test(requestId)) {
        throw new ApiError("NOT_FOUND", "这条公开样本不存在");
    }

    const doc = await getOptional(ctx.db.collection(REQUESTS), requestId);
    if (!doc || !isPubliclyVisible(doc)) {
        throw new ApiError("NOT_FOUND", "这条公开样本不存在");
    }

    const [myVote, votesResult] = await Promise.all([
        findMyVote(ctx, requestId),
        ctx.db
            .collection(VOTES)
            .where({ requestId })
            .limit(100)
            .get(),
    ]);
    return {
        request: publicRequest(
            { ...doc, _id: requestId },
            ctx,
            {
                myVote,
                tagSummary: summarizeVoteTags(votesResult.data),
            },
        ),
    };
}

async function settleVote(ctx, requestId, voteInput, validateCurrent) {
    const stableVoteId = voteDocId(requestId, ctx.openid);
    const transaction = await ctx.db.startTransaction();

    try {
        const requestResult = await transaction
            .collection(REQUESTS)
            .doc(requestId)
            .get();
        const current = requestResult.data;
        validateCurrent(current);
        if (current.ownerOpenid === ctx.openid) {
            throw new ApiError("OWNER_CANNOT_VOTE", "自己的这件事，不能自己投票");
        }

        const minVotes = Number(current.minVotes ?? MIN_VOTES);
        const currentStatus = deriveStatus(
            current.status,
            Number(current.yesCount || 0),
            Number(current.noCount || 0),
            current.expiresAt,
            Date.now(),
            minVotes,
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
        const nextStatus =
            minVotes === 0
                ? "pending"
                : settleAfterVote(yesCount, noCount, minVotes);
        const now = new Date();
        const updatedDoc = {
            ...current,
            _id: requestId,
            yesCount,
            noCount,
            status: nextStatus,
            updatedAt: now,
        };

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
        await sendResultNotificationIfReady(
            ctx,
            requestId,
            updatedDoc,
            nextStatus,
        );

        const votesResult = await ctx.db
            .collection(VOTES)
            .where({ requestId })
            .limit(100)
            .get();
        return {
            request: publicRequest(
                updatedDoc,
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
            throw new ApiError("RETRYABLE", "投票刚好在变化，请再试一次");
        }
        throw error;
    }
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

    return settleVote(ctx, found._id, voteInput, (current) => {
        if (!current || current.shareTokenHash !== tokenHash) {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
    });
}

async function publicVote(ctx, data) {
    const requestId = String(data.requestId || "");
    if (!/^[a-f0-9]{32}$/.test(requestId)) {
        throw new ApiError("NOT_FOUND", "这条公开样本不存在");
    }
    const voteInput = normalizeVoteInput(data);
    return settleVote(ctx, requestId, voteInput, (current) => {
        if (!current || !isPubliclyVisible(current)) {
            throw new ApiError("NOT_FOUND", "这条公开样本不存在");
        }
    });
}

async function reportPublic(ctx, data) {
    const requestId = String(data.requestId || "");
    if (!/^[a-f0-9]{32}$/.test(requestId)) {
        throw new ApiError("NOT_FOUND", "这条公开样本不存在");
    }
    const reason = normalizeReportReason(data);
    const reportId = reportDocId(requestId, ctx.openid);
    const transaction = await ctx.db.startTransaction();

    try {
        const requestResult = await transaction
            .collection(REQUESTS)
            .doc(requestId)
            .get();
        const current = requestResult.data;
        if (!current || !isPubliclyVisible(current)) {
            throw new ApiError("NOT_FOUND", "这条公开样本不存在");
        }

        const existing = await getOptional(
            transaction.collection(REPORTS),
            reportId,
        );
        if (existing) {
            throw new ApiError("ALREADY_REPORTED", "你已经举报过这条样本");
        }

        const reportCount = Number(current.reportCount || 0) + 1;
        const now = new Date();
        await transaction.collection(REPORTS).doc(reportId).set({
            data: {
                requestId,
                reporterOpenid: ctx.openid,
                reason,
                createdAt: now,
            },
        });
        await transaction.collection(REQUESTS).doc(requestId).update({
            data: {
                reportCount,
                moderationStatus: shouldHidePublic(reportCount)
                    ? "hidden"
                    : "approved",
                updatedAt: now,
            },
        });
        await transaction.commit();
        return {
            reportCount,
            hidden: shouldHidePublic(reportCount),
        };
    } catch (error) {
        await transaction.rollback();
        if (isTransactionConflict(error)) {
            throw new ApiError("RETRYABLE", "举报状态刚好在变化，请再试一次");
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

async function registerResultSubscription(ctx, data) {
    let requestId = String(data.requestId || "");
    let doc;
    let audience;
    let entrancePage;

    if (data.token) {
        const token = assertShareToken(data.token);
        const lookup = await ctx.db
            .collection(REQUESTS)
            .where({ shareTokenHash: hashShareToken(token) })
            .limit(1)
            .get();
        doc = lookup.data[0];
        if (!doc || doc.status === "revoked") {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
        requestId = doc._id;
        const myVote = await findMyVote(ctx, requestId);
        if (!myVote) {
            throw new ApiError(
                "VOTE_REQUIRED",
                "投票后才能订阅结果",
            );
        }
        audience = "voter";
        entrancePage = `/pages/spend-detail/index?requestId=${requestId}&token=${token}`;
    } else {
        const owned = await ownedRequest(ctx, requestId);
        doc = owned.doc;
        audience = "owner";
        entrancePage = `/pages/spend-detail/index?requestId=${requestId}`;
    }

    const status = deriveStatus(
        doc.status,
        Number(doc.yesCount || 0),
        Number(doc.noCount || 0),
        doc.expiresAt,
        Date.now(),
        Number(doc.minVotes ?? MIN_VOTES),
    );
    const now = new Date();
    await ctx.db
        .collection(RESULT_SUBSCRIPTIONS)
        .doc(resultSubscriptionDocId(requestId, ctx.openid))
        .set({
            data: {
                requestId,
                ownerOpenid: ctx.openid,
                subscriberOpenid: ctx.openid,
                audience,
                entrancePage,
                templateId: RESULT_TEMPLATE_ID,
                acceptedAt: now,
                sentAt: null,
                createdAt: now,
            },
        });
    if (status !== "pending") {
        await sendResultNotificationIfReady(
            ctx,
            requestId,
            doc,
            status,
        );
    }
    return { enabled: true };
}

async function endEarly(ctx, data) {
    const requestId = String(data.requestId || "");
    const { collection, doc } = await ownedRequest(ctx, requestId);
    const status = deriveStatus(
        doc.status,
        Number(doc.yesCount || 0),
        Number(doc.noCount || 0),
        doc.expiresAt,
        Date.now(),
        Number(doc.minVotes ?? MIN_VOTES),
    );
    if (status !== "pending") {
        throw new ApiError("VOTE_CLOSED", "这次观察已经结束");
    }

    const yesCount = Number(doc.yesCount || 0);
    const noCount = Number(doc.noCount || 0);
    const nextStatus =
        yesCount === noCount
            ? "undecided"
            : yesCount > noCount
              ? "approved"
              : "rejected";
    const now = new Date();
    const updatedDoc = {
        ...doc,
        status: nextStatus,
        endedReason: "manual",
        endedAt: now,
        updatedAt: now,
    };
    await collection.doc(requestId).update({
        data: {
            status: nextStatus,
            endedReason: "manual",
            endedAt: now,
            updatedAt: now,
        },
    });
    await sendResultNotificationIfReady(
        ctx,
        requestId,
        updatedDoc,
        nextStatus,
    );
    return { request: publicRequest(updatedDoc, ctx) };
}

async function removeImage(ctx, data) {
    const requestId = String(data.requestId || "");
    const fileId = String(data.fileId || "");
    const { collection, doc } = await ownedRequest(ctx, requestId);
    const images = Array.isArray(doc.images) ? doc.images : [];
    const remaining = images.filter((image) => image.fileId !== fileId);
    if (remaining.length === images.length) {
        throw new ApiError("IMAGE_NOT_FOUND", "这张图片不存在");
    }

    await collection.doc(requestId).update({
        data: {
            images: remaining,
            imageReviewStatus: remaining.length > 0 ? "approved" : "none",
            updatedAt: new Date(),
        },
    });
    try {
        await ctx.cloud.deleteFile({ fileList: [fileId] });
    } catch {
        // 数据库先移除引用，避免已删除图片继续展示
    }
    return {
        request: publicRequest(
            { ...doc, images: remaining },
            ctx,
        ),
    };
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
            Date.now(),
            Number(doc.minVotes ?? MIN_VOTES),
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
    let result;
    if (action === "create") result = await create(ctx, data);
    else if (action === "listMine") result = await listMine(ctx);
    else if (action === "listPublic") result = await listPublic(ctx, data);
    else if (action === "detail") result = await detail(ctx, data);
    else if (action === "publicDetail") result = await publicDetail(ctx, data);
    else if (action === "vote") result = await vote(ctx, data);
    else if (action === "publicVote") result = await publicVote(ctx, data);
    else if (action === "reportPublic") result = await reportPublic(ctx, data);
    if (action === "registerResultSubscription") {
        result = await registerResultSubscription(ctx, data);
    }
    if (action === "endEarly") result = await endEarly(ctx, data);
    if (action === "removeImage") result = await removeImage(ctx, data);
    if (action === "revoke" || action === "refreshToken" || action === "delete") {
        result = await manage(ctx, action, data);
    }
    if (result === undefined) {
        throw new ApiError("INVALID_ACTION", "不支持的操作");
    }
    return withTemporaryImageUrls(ctx, result);
}

module.exports = { dispatch };
