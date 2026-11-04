<template>
    <view class="detail-page">
        <view v-if="loading" class="state-card">
            <text>正在打开观察舱……</text>
        </view>

        <view v-else-if="error" class="state-card state-error">
            <text class="error-code">LINK ERROR</text>
            <text class="error-copy">{{ error }}</text>
            <view class="back-button" @click="backToSpend">回到冲动观察舱</view>
        </view>

        <template v-else-if="request">
            <view class="masthead">
                <view class="masthead-top">
                    <text class="masthead-kicker">LISTENING CHECK-IN</text>
                    <text class="status-pill" :class="statusClass">
                        {{ statusText }}
                    </text>
                </view>
                <text class="masthead-title">{{ request.productName }}</text>
                <view class="masthead-rule"></view>
            </view>

            <view v-if="request.priceCents > 0" class="price-line">
                <text class="price-symbol">¥</text>
                <text class="price-value">{{ request.priceLabel }}</text>
            </view>
            <view v-else class="no-cost-line">不需要金钱投入</view>

            <SpendImageGallery
                v-if="request.images.length > 0"
                :images="request.images"
                :can-remove="request.isOwner"
                @preview="previewImage"
                @remove="removeImage"
            />

            <view class="verdict-strip" :class="statusClass">
                <PetMascot
                    :visual="petTeam.lead.visual"
                    variant="badge"
                    :size="54"
                    :action="spendPetAction"
                    class="verdict-pet"
                />
                <view class="verdict-copy">
                    <text class="verdict-main">{{ verdictTitle }}</text>
                    <text class="verdict-sub">{{ verdictSub }}</text>
                </view>
            </view>

            <view class="vote-board">
                <view class="vote-board-head">
                    <text>朋友怎么说</text>
                    <text>{{ voteProgressText }}</text>
                </view>
                <view v-if="request.minVotes > 0" class="vote-progress">
                    <view
                        class="vote-progress-fill"
                        :style="{ width: voteProgressPercent + '%' }"
                    ></view>
                </view>
                <view class="vote-counts">
                    <text>可以 {{ request.yesCount }}</text>
                    <text>再想想 {{ request.noCount }}</text>
                    <text>{{ remainingText }}</text>
                </view>
                <view v-if="tagTotal > 0" class="tag-summary">
                    <text class="tag-summary-title">朋友的理由</text>
                    <view class="tag-summary-list">
                        <view
                            v-for="item in request.tagSummary"
                            :key="item.tag"
                            class="tag-summary-chip"
                        >
                            <text>{{ reasonTagLabel(item.tag) }}</text>
                            <text class="tag-summary-count">× {{ item.count }}</text>
                        </view>
                    </view>
                </view>
            </view>

            <view class="statement-card">
                <view class="statement-block">
                    <text class="statement-label">当时的想法</text>
                    <text class="statement-copy">{{ request.reason }}</text>
                </view>
                <view class="statement-block">
                    <text class="statement-label">替代方案</text>
                    <text class="statement-copy">
                        {{ request.alternative || "没有写替代方案" }}
                    </text>
                </view>
                <text class="created-at">放进来的时间 {{ formatDate(request.createdAtMs) }}</text>
            </view>

            <view v-if="request.myVote" class="already-voted">
                <text>你的想法：{{ request.myVote === "yes" ? "可以" : "再想想" }}</text>
            </view>

            <view v-else-if="request.canVote" class="vote-panel">
                <text class="vote-panel-title">朋友，你怎么看？</text>
                <text class="vote-panel-sub">看看这些信息，说说你的真实想法。</text>
                <view class="tag-list">
                    <view
                        v-for="(row, rowIndex) in reasonTagRows"
                        :key="rowIndex"
                        class="tag-row"
                    >
                        <view
                            v-for="tag in row"
                            :key="tag.value"
                            class="tag-chip"
                            :class="{ 'tag-chip-active': reasonTag === tag.value }"
                            @click="reasonTag = tag.value"
                        >
                            <text>{{ tag.label }}</text>
                        </view>
                    </view>
                </view>
                <view class="vote-actions">
                    <view class="vote-button vote-reject" @click="submitVote('no')">
                        再想想
                    </view>
                    <view class="vote-button vote-approve" @click="submitVote('yes')">
                        可以
                    </view>
                </view>
            </view>

            <view class="next-sample-card">
                <view class="next-sample-copy">
                    <text class="next-sample-title">
                        {{ request.isOwner ? "还有别的事？" : "你也有拿不准的事？" }}
                    </text>
                    <text class="next-sample-sub">
                        {{
                            request.isOwner
                                ? "再放一条进来，继续让朋友帮你看。"
                                : "也放一条进来，让朋友帮你看看。"
                        }}
                    </text>
                </view>
                <view class="next-sample-action" @click="goCreate">
                    {{ request.isOwner ? "再放一条进来" : "我也放一条" }}
                </view>
            </view>

            <view v-if="request.isOwner" class="owner-panel">
                <view class="owner-head">
                    <text class="owner-title">我的操作</text>
                    <text class="owner-note">链接只发给熟人，转发后无法收回范围</text>
                </view>

                <view class="owner-actions">
                    <view class="owner-action-row">
                        <view class="owner-action-cell">
                            <button
                                class="owner-action owner-action-primary"
                                open-type="share"
                            >
                                叫朋友来看看
                            </button>
                        </view>
                        <view
                            v-if="request.status === 'pending'"
                            class="owner-action-cell"
                        >
                            <view
                                class="owner-action owner-action-secondary"
                                @click="endEarly"
                            >
                                提前结束
                            </view>
                        </view>
                    </view>
                    <view class="owner-action-row">
                        <view class="owner-action-cell">
                            <view
                                class="owner-action owner-action-danger"
                                @click="remove"
                            >
                                删掉记录
                            </view>
                        </view>
                    </view>
                </view>
            </view>

            <view class="footnote">
                <text>投票结果仅供娱乐，不构成专业建议。</text>
            </view>
        </template>
    </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShareAppMessage, onUnload } from "@dcloudio/uni-app";
import {
    deleteSpendRequest,
    endSpendRequest,
    getSpendRequest,
    refreshSpendToken,
    registerSpendResultSubscription,
    removeSpendImage,
    voteSpendRequest,
    type SpendReasonTag,
    type SpendRequestView,
    type SpendStatus,
} from "@/utils/spend-cloud";
import {
    REASON_TAG_OPTIONS,
    STATUS_LABELS,
    reasonTagLabel,
    remainingLabel,
} from "@/utils/spend-format";
import SpendImageGallery from "@/components/spend-image-gallery.vue";
import PetMascot from "@/components/pet-mascot.vue";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import type { PetAction } from "@/data/desktop-pets";
import { requestSpendResultReminder } from "@/utils/subscribe-message";

// 私密观察详情不开放朋友圈分享，避免邀请 token 进入公开传播链路。
const requestId = ref("");
const inviteToken = ref("");
const shareToken = ref("");
const request = ref<SpendRequestView | null>(null);
const loading = ref(true);
const error = ref("");
const reasonTag = ref<SpendReasonTag | "">("");
const voting = ref(false);
const now = ref(Date.now());
const petTeam = getDailyPetTeam();
let timer: ReturnType<typeof setInterval> | undefined;
let shareTokenPromise: Promise<string> | null = null;

const statusText = computed(() =>
    request.value ? STATUS_LABELS[request.value.status] : "",
);
const statusClass = computed(() =>
    request.value ? `status-${request.value.status}` : "",
);
const totalVotes = computed(() =>
    request.value ? request.value.yesCount + request.value.noCount : 0,
);
const voteProgressText = computed(() => {
    if (!request.value) return "";
    if (request.value.minVotes === 0) {
        return `不限票 · 已投 ${totalVotes.value}`;
    }
    return `${totalVotes.value}/${request.value.minVotes}`;
});
const voteProgressPercent = computed(() => {
    if (!request.value || request.value.minVotes === 0) return 0;
    return Math.min(
        100,
        Math.round((totalVotes.value / request.value.minVotes) * 100),
    );
});
const tagTotal = computed(() =>
    request.value
        ? request.value.tagSummary.reduce((sum, item) => sum + item.count, 0)
        : 0,
);
const reasonTagRows = computed(() => {
    const rows: Array<(typeof REASON_TAG_OPTIONS)[number][]> = [];
    for (let index = 0; index < REASON_TAG_OPTIONS.length; index += 2) {
        rows.push(REASON_TAG_OPTIONS.slice(index, index + 2));
    }
    return rows;
});
const remainingText = computed(() =>
    request.value ? remainingLabel(request.value.expiresAtMs, now.value) : "",
);
const verdictTitle = computed(() => {
    if (!request.value) return "";
    const map: Record<SpendStatus, string> = {
        pending: "等朋友来看看",
        approved: "朋友们说，可以",
        rejected: "朋友们说，先再想想",
        undecided: "双方持平",
        revoked: "你已经把它拿回来了",
    };
    return map[request.value.status];
});
const verdictSub = computed(() => {
    if (!request.value) return "";
    if (request.value.status === "pending") {
        if (request.value.minVotes === 0) {
            return `已经收到 ${totalVotes.value} 票，到期后看多数意见`;
        }
        return `还差 ${Math.max(
            0,
            request.value.minVotes - totalVotes.value,
        )} 票，听听大家怎么说`;
    }
    return `最终票数：${request.value.yesCount} 说可以 / ${request.value.noCount} 说再想想`;
});

const spendPetAction = computed<PetAction>(() => {
    const status = request.value?.status;
    if (status === "approved") return "happy";
    if (status === "rejected") return "shy";
    if (status === "revoked") return "sleep";
    if (status === "pending") return "wave";
    return "idle";
});

function shareTokenCacheKey(requestId: string) {
    return `spend_share_token_${requestId}`;
}

function cacheShareToken(requestId: string, token: string, expiresAtMs: number) {
    try {
        uni.setStorageSync(
            shareTokenCacheKey(requestId),
            JSON.stringify({ token, expiresAtMs }),
        );
    } catch {
        // 本地缓存失败不影响使用当前页面内的令牌
    }
}

function readCachedShareToken(requestId: string, expiresAtMs: number): string {
    if (Date.now() >= expiresAtMs) return "";
    try {
        const raw = uni.getStorageSync(shareTokenCacheKey(requestId));
        if (!raw) return "";
        const cached = JSON.parse(raw) as { token?: string; expiresAtMs?: number };
        return cached.token && Number(cached.expiresAtMs) === expiresAtMs
            ? cached.token
            : "";
    } catch {
        return "";
    }
}

function clearCachedShareToken(requestId: string) {
    try {
        uni.removeStorageSync(shareTokenCacheKey(requestId));
    } catch {
        // 静默处理本地缓存清理失败
    }
}

async function ensureShareToken(): Promise<string> {
    if (shareToken.value) return shareToken.value;
    if (!request.value) {
        throw new Error("这条记录还没加载好");
    }
    if (!request.value.isOwner) {
        throw new Error("只有创建它的人可以生成邀请链接");
    }
    if (shareTokenPromise) return shareTokenPromise;

    shareTokenPromise = refreshSpendToken(request.value.id)
        .then((token) => {
            shareToken.value = token;
            if (request.value) {
                cacheShareToken(
                    request.value.id,
                    token,
                    request.value.expiresAtMs,
                );
            }
            return token;
        })
        .finally(() => {
            shareTokenPromise = null;
        });

    return shareTokenPromise;
}

async function load() {
    loading.value = true;
    error.value = "";
    try {
        try {
            request.value = await getSpendRequest(
                inviteToken.value
                    ? { token: inviteToken.value }
                    : { requestId: requestId.value },
            );
        } catch (err) {
            if (!inviteToken.value || !requestId.value) throw err;
            request.value = await getSpendRequest({ requestId: requestId.value });
        }
        if (!Array.isArray(request.value.tagSummary)) {
            request.value.tagSummary = [];
        }
        if (request.value.isOwner) {
            if (inviteToken.value) {
                shareToken.value = inviteToken.value;
                cacheShareToken(
                    request.value.id,
                    inviteToken.value,
                    request.value.expiresAtMs,
                );
            } else {
                shareToken.value = readCachedShareToken(
                    request.value.id,
                    request.value.expiresAtMs,
                );
                if (!shareToken.value) {
                    void ensureShareToken().catch(() => {
                        // 用户点击分享时会再次尝试，并在失败时提示
                    });
                }
            }
        }
    } catch (err) {
        request.value = null;
        error.value = err instanceof Error ? err.message : "加载失败，请重试";
    } finally {
        loading.value = false;
    }
}

async function submitVote(vote: "yes" | "no") {
    if (voting.value || !inviteToken.value) return;
    voting.value = true;
    try {
        let resultSubscriptionAccepted = false;
        try {
            resultSubscriptionAccepted =
                (await requestSpendResultReminder()) === "accepted";
        } catch {
            // 订阅失败不影响投票
        }
        request.value = await voteSpendRequest({
            token: inviteToken.value,
            vote,
            reasonTag: reasonTag.value,
        });
        if (resultSubscriptionAccepted) {
            try {
                await registerSpendResultSubscription(
                    request.value.id,
                    inviteToken.value,
                );
            } catch {
                // 投票已经生效，订阅登记失败不覆盖结果
            }
        }
        if (!Array.isArray(request.value.tagSummary)) {
            request.value.tagSummary = [];
        }
        uni.showToast({ title: "收到，等朋友来看看", icon: "success" });
    } catch (err) {
        uni.showToast({
            title: err instanceof Error ? err.message : "投票失败，请重试",
            icon: "none",
        });
        await load();
    } finally {
        voting.value = false;
    }
}

function endEarly() {
    if (!request.value) return;
    uni.showModal({
        title: "提前结束？",
        content: "结束后不能继续投票，已投票的人仍可打开链接查看结果。",
        success: async (result) => {
            if (!result.confirm || !request.value) return;
            try {
                request.value = await endSpendRequest(request.value.id);
                uni.showToast({ title: "已提前结束", icon: "success" });
            } catch (err) {
                uni.showToast({
                    title: err instanceof Error ? err.message : "结束失败",
                    icon: "none",
                });
            }
        },
    });
}

function remove() {
    if (!request.value) return;
    uni.showModal({
        title: "删掉这条记录？",
        content: "这条冲动和朋友的投票都会被删除，不能恢复。",
        confirmColor: "#CC4B37",
        success: async (result) => {
            if (!result.confirm || !request.value) return;
            try {
                await deleteSpendRequest(request.value.id);
                clearCachedShareToken(request.value.id);
                uni.showToast({ title: "已删除", icon: "success" });
                setTimeout(backToSpend, 500);
            } catch (err) {
                uni.showToast({
                    title: err instanceof Error ? err.message : "删除失败",
                    icon: "none",
                });
            }
        },
    });
}

function backToSpend() {
    uni.switchTab({ url: "/pages/spend/index" });
}

function previewImage(index: number) {
    if (!request.value) return;
    const urls = request.value.images.map(
        (image) => image.url || image.fileId,
    );
    uni.previewImage({
        current: urls[index],
        urls,
    });
}

function removeImage(fileId: string) {
    if (!request.value) return;
    uni.showModal({
        title: "删除这张图片？",
        content: "删除后无法恢复。",
        confirmColor: "#CC4B37",
        success: async (result) => {
            if (!result.confirm || !request.value) return;
            try {
                request.value = await removeSpendImage({
                    requestId: request.value.id,
                    fileId,
                });
                uni.showToast({ title: "图片已删除", icon: "success" });
            } catch (error) {
                uni.showToast({
                    title:
                        error instanceof Error ? error.message : "删除失败",
                    icon: "none",
                });
            }
        },
    });
}

function goCreate() {
    uni.navigateTo({ url: "/pages/spend-create/index" });
}

function formatDate(ms: number) {
    const date = new Date(ms);
    return `${date.getMonth() + 1}月${date.getDate()}日 ${String(
        date.getHours(),
    ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

onLoad((query) => {
    requestId.value = String(query?.requestId || "");
    inviteToken.value = String(query?.token || "");
    if (!requestId.value && !inviteToken.value) {
        loading.value = false;
        error.value = "链接无效或已失效";
        return;
    }
    load();
    timer = setInterval(() => {
        now.value = Date.now();
    }, 30000);
});

onUnload(() => {
    if (timer) clearInterval(timer);
});

onShareAppMessage(() => {
    const fallback = {
        title: "来冲动观察舱，先看看这次冲动",
        path: "/pages/spend/index",
    };
    if (!request.value) return fallback;

    const tokenPromise = request.value.isOwner
        ? ensureShareToken()
        : Promise.resolve(inviteToken.value);
    return tokenPromise
        .then((token) => ({
            ...(token
                ? {
                      title: request.value?.isOwner
                          ? "来帮我听听劝，这件事该不该做？"
                          : "一起看看这件事，投个票？",
                      path: `/pages/spend-detail/index?token=${encodeURIComponent(token)}`,
                  }
                : fallback),
        }))
        .catch((error) => {
            uni.showToast({
                title:
                    error instanceof Error
                        ? error.message
                        : "邀请链接生成失败，请重试",
                icon: "none",
            });
            return Promise.reject(error);
        });
});
</script>

<style>
page {
    background: #f9f8f6;
}
</style>

<style scoped>
.detail-page {
    min-height: 100vh;
    padding: 40rpx 48rpx 72rpx;
    background: #f9f8f6;
    color: #1a1a1a;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.state-card {
    margin-top: 160rpx;
    padding: 48rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    text-align: center;
    color: #777;
    font-size: 24rpx;
}

.state-error {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
}

.error-code {
    color: #cc4b37;
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
}

.error-copy {
    color: #1a1a1a;
    font-size: 28rpx;
    font-weight: 800;
}

.back-button {
    padding: 24rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    text-align: center;
    line-height: 1.4;
}

.back-button:active {
    opacity: 0.8;
}

.masthead {
    border-top: 4rpx solid #1a1a1a;
    padding-top: 16rpx;
}

.masthead-top,
.vote-board-head,
.vote-counts,
.owner-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.masthead-kicker {
    color: #777;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 3rpx;
}

.masthead-title {
    display: block;
    margin-top: 12rpx;
    font-size: 56rpx;
    font-weight: 900;
    line-height: 1.15;
}

.masthead-rule {
    height: 4rpx;
    margin-top: 20rpx;
    background: #1a1a1a;
}

.status-pill {
    padding: 6rpx 12rpx;
    border: 1rpx solid currentColor;
    font-size: 18rpx;
    font-weight: 800;
}

.status-pending {
    color: #9a6a00;
}

.status-approved {
    color: #247a56;
}

.status-rejected {
    color: #a33325;
}

.status-undecided,
.status-revoked {
    color: #777;
}

.price-line {
    display: flex;
    align-items: baseline;
    padding: 34rpx 0 26rpx;
}

.price-symbol {
    color: #cc4b37;
    font-size: 40rpx;
    font-weight: 900;
}

.price-value {
    margin-left: 8rpx;
    font-size: 76rpx;
    font-weight: 900;
    line-height: 1;
}

.no-cost-line {
    padding: 28rpx 0 22rpx;
    color: #817a72;
    font-size: 23rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
}

.verdict-strip {
    display: flex;
    align-items: center;
    gap: 16rpx;
    padding: 24rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.verdict-copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6rpx;
    min-width: 0;
}

.verdict-pet {
    flex-shrink: 0;
}

.verdict-main {
    color: #1a1a1a;
    font-size: 32rpx;
    font-weight: 900;
}

.verdict-sub {
    color: #777;
    font-size: 20rpx;
}

.vote-board {
    margin-top: 28rpx;
    padding: 24rpx 26rpx;
    border: 2rpx dashed #aaa;
    background: #f2eee9;
}

.vote-board-head {
    font-size: 22rpx;
    font-weight: 800;
}

.vote-progress {
    height: 12rpx;
    margin: 20rpx 0;
    overflow: hidden;
    border: 1rpx solid #1a1a1a;
    background: #fff;
}

.vote-progress-fill {
    height: 100%;
    background: #cc4b37;
    transition: width 180ms ease;
}

.vote-counts {
    color: #666;
    font-size: 19rpx;
}

.tag-summary {
    margin-top: 18rpx;
    padding-top: 14rpx;
    border-top: 1rpx dashed #bbb;
}

.tag-summary-title {
    display: block;
    color: #1a1a1a;
    font-size: 18rpx;
    font-weight: 800;
}

.tag-summary-list {
    display: flex;
    flex-wrap: wrap;
    gap: 10rpx 12rpx;
    margin-top: 12rpx;
}

.tag-summary-chip {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    padding: 8rpx 12rpx;
    border: 1rpx solid #1a1a1a;
    background: #fff;
    color: #555;
    font-size: 19rpx;
    line-height: 1;
}

.tag-summary-count {
    color: #cc4b37;
    font-weight: 900;
}

.statement-card {
    margin-top: 28rpx;
    padding: 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
}

.statement-block {
    padding: 0 0 24rpx;
    margin-bottom: 24rpx;
    border-bottom: 1rpx dashed #ccc;
}

.statement-block:last-of-type {
    padding-bottom: 0;
    margin-bottom: 0;
    border-bottom: 0;
}

.statement-label {
    display: block;
    color: #999;
    font-size: 19rpx;
    font-weight: 800;
    letter-spacing: 2rpx;
}

.statement-copy {
    display: block;
    margin-top: 10rpx;
    font-size: 27rpx;
    font-weight: 600;
    line-height: 1.65;
}

.created-at {
    display: block;
    margin-top: 24rpx;
    color: #aaa;
    font-size: 18rpx;
    text-align: right;
}

.already-voted {
    margin-top: 24rpx;
    padding: 20rpx 24rpx;
    border-left: 6rpx solid #247a56;
    background: #eaf5ef;
    color: #247a56;
    font-size: 22rpx;
    font-weight: 800;
}

.vote-panel,
.owner-panel {
    margin-top: 32rpx;
    padding: 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.vote-panel-title,
.owner-title {
    display: block;
    font-size: 30rpx;
    font-weight: 900;
}

.vote-panel-sub,
.owner-note {
    display: block;
    margin-top: 8rpx;
    color: #888;
    font-size: 19rpx;
    line-height: 1.5;
}

.tag-list {
    display: flex;
    flex-direction: column;
    margin-top: 20rpx;
}

.tag-row {
    display: flex;
}

.tag-row + .tag-row {
    margin-top: 12rpx;
}

.tag-chip {
    flex: 1 1 0;
    min-width: 0;
    margin-right: 12rpx;
    box-sizing: border-box;
    padding: 10rpx 16rpx;
    border: 1rpx solid #bbb;
    color: #666;
    font-size: 19rpx;
    text-align: center;
}

.tag-chip:last-child {
    margin-right: 0;
}

.tag-chip-active {
    border-color: #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
}

.vote-actions {
    display: flex;
    gap: 18rpx;
    margin-top: 26rpx;
}

.vote-button {
    flex: 1;
    padding: 22rpx 0;
    border: 2rpx solid #1a1a1a;
    font-size: 26rpx;
    font-weight: 900;
    text-align: center;
}

.vote-reject {
    background: #fff;
    color: #a33325;
}

.vote-approve {
    background: #cc4b37;
    color: #fff;
}

.next-sample-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24rpx;
    margin-top: 32rpx;
    padding: 26rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
}

.next-sample-copy {
    flex: 1;
    min-width: 0;
}

.next-sample-title {
    display: block;
    font-size: 27rpx;
    font-weight: 900;
}

.next-sample-sub {
    display: block;
    margin-top: 7rpx;
    color: #bbb;
    font-size: 18rpx;
    line-height: 1.5;
}

.next-sample-action {
    flex-shrink: 0;
    padding: 16rpx 20rpx;
    border: 2rpx solid #f9f8f6;
    background: #cc4b37;
    font-size: 21rpx;
    font-weight: 900;
    line-height: 1.3;
    text-align: center;
}

.next-sample-action:active {
    transform: translate(1rpx, 1rpx);
}

.owner-head {
    align-items: flex-start;
    gap: 20rpx;
    padding-bottom: 20rpx;
    border-bottom: 1rpx dashed #ccc;
}

.owner-note {
    flex: 1;
    margin-top: 0;
    text-align: right;
}

.owner-actions {
    display: flex;
    flex-direction: column;
    margin-top: 24rpx;
}

.owner-action-row {
    display: flex;
    align-items: stretch;
}

.owner-action-row + .owner-action-row {
    margin-top: 16rpx;
}

.owner-action-cell {
    display: flex;
    flex: 1 1 0;
    width: 0;
    min-width: 0;
}

.owner-action-cell + .owner-action-cell {
    margin-left: 16rpx;
}

.owner-action {
    display: flex;
    flex: 1 1 auto;
    justify-content: center;
    align-items: center;
    width: 100%;
    min-width: 0;
    margin: 0;
    min-height: 84rpx;
    box-sizing: border-box;
    padding: 16rpx 12rpx;
    border: 2rpx solid #1a1a1a;
    font-size: 21rpx;
    font-weight: 900;
    line-height: 1.35;
    text-align: center;
}

button.owner-action {
    width: 100%;
    min-width: 0;
    margin: 0;
    line-height: 1.35;
}

button.owner-action::after {
    border: 0;
}

.owner-action-primary {
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}

.owner-action-secondary {
    background: #fff;
    color: #1a1a1a;
}

.owner-action-danger {
    border-color: #8f2f24;
    background: #cc4b37;
    color: #fff;
}

.owner-action:active {
    transform: translate(1rpx, 1rpx);
}

.footnote {
    margin-top: 48rpx;
    color: #999;
    font-size: 18rpx;
    text-align: center;
}
</style>
