<template>
    <view class="detail-page">
        <view v-if="loading" class="state-card">
            <text>正在调取审批记录……</text>
        </view>

        <view v-else-if="error" class="state-card state-error">
            <text class="error-code">LINK ERROR</text>
            <text class="error-copy">{{ error }}</text>
            <view class="back-button" @click="backToSpend">回到消费冷静室</view>
        </view>

        <template v-else-if="request">
            <view class="masthead">
                <view class="masthead-top">
                    <text class="masthead-kicker">SPEND APPROVAL</text>
                    <text class="status-pill" :class="statusClass">
                        {{ statusText }}
                    </text>
                </view>
                <text class="masthead-title">{{ request.productName }}</text>
                <view class="masthead-rule"></view>
            </view>

            <view class="price-line">
                <text class="price-symbol">¥</text>
                <text class="price-value">{{ request.priceLabel }}</text>
            </view>

            <view class="verdict-strip" :class="statusClass">
                <text class="verdict-main">{{ verdictTitle }}</text>
                <text class="verdict-sub">{{ verdictSub }}</text>
            </view>

            <view class="vote-board">
                <view class="vote-board-head">
                    <text>审批进度</text>
                    <text>{{ totalVotes }}/{{ request.minVotes }}</text>
                </view>
                <view class="vote-dots">
                    <view
                        v-for="index in request.minVotes"
                        :key="index"
                        class="vote-dot"
                        :class="{ 'vote-dot-filled': index <= totalVotes }"
                    ></view>
                </view>
                <view class="vote-counts">
                    <text>通过 {{ request.yesCount }}</text>
                    <text>驳回 {{ request.noCount }}</text>
                    <text>{{ remainingText }}</text>
                </view>
            </view>

            <view class="statement-card">
                <view class="statement-block">
                    <text class="statement-label">购买理由</text>
                    <text class="statement-copy">{{ request.reason }}</text>
                </view>
                <view class="statement-block">
                    <text class="statement-label">替代方案</text>
                    <text class="statement-copy">
                        {{ request.alternative || "申请人没有提供替代方案" }}
                    </text>
                </view>
                <text class="created-at">发起于 {{ formatDate(request.createdAtMs) }}</text>
            </view>

            <view v-if="request.myVote" class="already-voted">
                <text>你投的是：{{ request.myVote === "yes" ? "通过" : "驳回" }}</text>
            </view>

            <view v-else-if="request.canVote" class="vote-panel">
                <text class="vote-panel-title">轮到你批了</text>
                <text class="vote-panel-sub">只凭对方写下的信息判断，别替 TA 冲动。</text>
                <view class="tag-list">
                    <view
                        v-for="tag in REASON_TAG_OPTIONS"
                        :key="tag.value"
                        class="tag-chip"
                        :class="{ 'tag-chip-active': reasonTag === tag.value }"
                        @click="reasonTag = tag.value"
                    >
                        <text>{{ tag.label }}</text>
                    </view>
                </view>
                <view class="vote-actions">
                    <view class="vote-button vote-reject" @click="submitVote('no')">
                        驳回
                    </view>
                    <view class="vote-button vote-approve" @click="submitVote('yes')">
                        通过
                    </view>
                </view>
            </view>

            <view v-if="request.isOwner" class="owner-panel">
                <view class="owner-head">
                    <text class="owner-title">申请人操作</text>
                    <text class="owner-note">链接只给熟人，转发后无法收回访问范围</text>
                </view>

                <button
                    v-if="shareToken"
                    class="share-button"
                    open-type="share"
                >
                    分享给朋友审批
                </button>
                <view v-else class="share-button" @click="generateShareLink">
                    生成邀请链接
                </view>
                <view class="text-action" @click="generateShareLink">
                    {{ shareToken ? "重新生成分享链接" : "刷新邀请令牌" }}
                </view>

                <view
                    v-if="request.status === 'pending'"
                    class="text-action text-action-muted"
                    @click="revoke"
                >
                    撤回申请
                </view>
                <view class="text-action text-action-danger" @click="remove">
                    删除这条申请
                </view>
            </view>

            <view class="footnote">
                <text>审批结果仅供娱乐，不构成消费或金融建议。</text>
            </view>
        </template>
    </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShareAppMessage, onShow, onUnload } from "@dcloudio/uni-app";
import {
    deleteSpendRequest,
    getSpendRequest,
    refreshSpendToken,
    revokeSpendRequest,
    voteSpendRequest,
    type SpendReasonTag,
    type SpendRequestView,
    type SpendStatus,
} from "@/utils/spend-cloud";
import {
    REASON_TAG_OPTIONS,
    STATUS_LABELS,
    remainingLabel,
} from "@/utils/spend-format";

const requestId = ref("");
const inviteToken = ref("");
const shareToken = ref("");
const request = ref<SpendRequestView | null>(null);
const loading = ref(true);
const error = ref("");
const reasonTag = ref<SpendReasonTag | "">("");
const voting = ref(false);
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | undefined;
let firstShow = true;

const statusText = computed(() =>
    request.value ? STATUS_LABELS[request.value.status] : "",
);
const statusClass = computed(() =>
    request.value ? `status-${request.value.status}` : "",
);
const totalVotes = computed(() =>
    request.value ? request.value.yesCount + request.value.noCount : 0,
);
const remainingText = computed(() =>
    request.value ? remainingLabel(request.value.expiresAtMs, now.value) : "",
);
const verdictTitle = computed(() => {
    if (!request.value) return "";
    const map: Record<SpendStatus, string> = {
        pending: "等待朋友落槌",
        approved: "批了，买吧",
        rejected: "驳回，再想想",
        undecided: "没批完，先缓缓",
        revoked: "申请人已撤回",
    };
    return map[request.value.status];
});
const verdictSub = computed(() => {
    if (!request.value) return "";
    if (request.value.status === "pending") return "把链接发给至少三位朋友";
    return `最终票数：通过 ${request.value.yesCount} / 驳回 ${request.value.noCount}`;
});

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
        if (request.value.isOwner && inviteToken.value) {
            shareToken.value = inviteToken.value;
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
        request.value = await voteSpendRequest({
            token: inviteToken.value,
            vote,
            reasonTag: reasonTag.value,
        });
        uni.showToast({ title: "审批已记录", icon: "success" });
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

async function generateShareLink() {
    if (!request.value) return;
    try {
        shareToken.value = await refreshSpendToken(request.value.id);
        uni.showToast({ title: "已生成新链接，旧链接已失效", icon: "none" });
    } catch (err) {
        uni.showToast({
            title: err instanceof Error ? err.message : "生成失败，请重试",
            icon: "none",
        });
    }
}

function revoke() {
    if (!request.value) return;
    uni.showModal({
        title: "撤回申请？",
        content: "撤回后，已经打开的邀请链接也不能继续投票。",
        success: async (result) => {
            if (!result.confirm || !request.value) return;
            try {
                await revokeSpendRequest(request.value.id);
                shareToken.value = "";
                await load();
            } catch (err) {
                uni.showToast({
                    title: err instanceof Error ? err.message : "撤回失败",
                    icon: "none",
                });
            }
        },
    });
}

function remove() {
    if (!request.value) return;
    uni.showModal({
        title: "永久删除？",
        content: "申请和关联投票都会被删除，无法恢复。",
        confirmColor: "#CC4B37",
        success: async (result) => {
            if (!result.confirm || !request.value) return;
            try {
                await deleteSpendRequest(request.value.id);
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

onShow(() => {
    if (firstShow) {
        firstShow = false;
        return;
    }
    if (requestId.value || inviteToken.value) load();
});

onUnload(() => {
    if (timer) clearInterval(timer);
});

onShareAppMessage(() => {
    if (shareToken.value) {
        return {
            title: "帮我批一下这笔冲动消费",
            path: `/pages/spend-detail/index?token=${encodeURIComponent(
                shareToken.value,
            )}`,
        };
    }
    return {
        title: "来消费冷静室，先把冲动放一放",
        path: "/pages/spend/index",
    };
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

.back-button,
.share-button {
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

.back-button:active,
.share-button:active {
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

.verdict-strip {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
    padding: 24rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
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

.vote-dots {
    display: flex;
    gap: 10rpx;
    margin: 20rpx 0;
}

.vote-dot {
    flex: 1;
    height: 14rpx;
    border: 1rpx solid #1a1a1a;
    background: transparent;
}

.vote-dot-filled {
    background: #cc4b37;
}

.vote-counts {
    color: #666;
    font-size: 19rpx;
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
    flex-wrap: wrap;
    gap: 12rpx;
    margin-top: 20rpx;
}

.tag-chip {
    padding: 10rpx 16rpx;
    border: 1rpx solid #bbb;
    color: #666;
    font-size: 19rpx;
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

.share-button {
    width: 100%;
    margin-top: 24rpx;
    box-sizing: border-box;
}

button.share-button::after {
    border: 0;
}

.text-action {
    margin-top: 20rpx;
    color: #cc4b37;
    font-size: 21rpx;
    font-weight: 800;
    text-align: center;
}

.text-action-muted {
    color: #777;
}

.text-action-danger {
    color: #a33325;
}

.footnote {
    margin-top: 48rpx;
    color: #999;
    font-size: 18rpx;
    text-align: center;
}
</style>
