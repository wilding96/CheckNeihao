<template>
    <view class="public-page">
        <view v-if="loading" class="state-card">
            <text>正在打开这条公开样本……</text>
        </view>

        <view v-else-if="error" class="state-card error-card">
            <text class="error-code">NOT AVAILABLE</text>
            <text>{{ error }}</text>
            <view class="back-button" @click="backToSquare">回到听劝大厅</view>
        </view>

        <template v-else-if="request">
            <view class="masthead">
                <view class="masthead-top">
                    <text class="masthead-kicker">PUBLIC HALL</text>
                    <text class="status-pill" :class="statusClass">
                        {{ PUBLIC_STATUS_LABELS[request.status] }}
                    </text>
                </view>
                <view class="author-line">
                    <view
                        class="anon-avatar"
                        :class="
                            'tone-' +
                            anonymousAliasTone(request.anonymousAlias)
                        "
                    >
                        {{ request.anonymousAlias.slice(0, 2) }}
                    </view>
                    <view class="author-copy">
                        <text class="author-name">
                            匿名 {{ request.anonymousAlias }}
                        </text>
                        <text class="author-meta">
                            {{ publicCategoryLabel(request.publicCategory) }}
                            · {{ formatDate(request.createdAtMs) }}
                        </text>
                    </view>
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
                <text class="verdict-main">{{ verdictTitle }}</text>
                <text class="verdict-sub">{{ verdictSub }}</text>
            </view>

            <SpendResultReminder
                v-if="request.isOwner && request.status === 'pending'"
                :request-id="request.id"
            />

            <view class="vote-board">
                <view class="vote-board-head">
                    <text>大家怎么说</text>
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
                <view
                    v-if="tagTotal > 0"
                    class="tag-summary-toggle"
                    @click="showTags = !showTags"
                >
                    <text>{{ showTags ? "收起理由" : "看看理由" }}</text>
                    <text class="tag-summary-badge">{{ tagTotal }}</text>
                </view>
                <view v-if="showTags && tagTotal > 0" class="tag-summary-panel">
                    <view
                        v-for="item in request.tagSummary"
                        :key="item.tag"
                        class="tag-summary-row"
                    >
                        <text>{{ reasonTagLabel(item.tag) }}</text>
                        <text class="tag-summary-count">× {{ item.count }}</text>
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
            </view>

            <view v-if="request.myVote" class="already-voted">
                <text>
                    你的想法：
                    {{ request.myVote === "yes" ? "可以" : "再想想" }}
                </text>
            </view>

            <view v-else-if="request.canVote" class="vote-panel">
                <text class="vote-panel-title">轮到你了，怎么劝？</text>
                <text class="vote-panel-sub">
                    看看这些信息，说说你的真实想法。
                </text>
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
                            :class="{ active: reasonTag === tag.value }"
                            @click="reasonTag = tag.value"
                        >
                            {{ tag.label }}
                        </view>
                    </view>
                </view>
                <view class="vote-actions">
                    <view class="vote-button reject" @click="submitVote('no')">
                        再想想
                    </view>
                    <view class="vote-button approve" @click="submitVote('yes')">
                        可以
                    </view>
                </view>
            </view>

            <view class="next-sample-card">
                <view>
                    <text class="next-title">你也有拿不准的事？</text>
                    <text class="next-copy">也放一条，让大厅里的朋友看看。</text>
                </view>
                <view class="next-action" @click="goCreate">我也放一条</view>
            </view>

            <view v-if="!request.isOwner" class="report-row">
                <text @click="reportSample">举报这条内容</text>
            </view>

            <view class="footnote">
                <text>公开投票仅供娱乐，不构成专业建议。</text>
            </view>
        </template>
    </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import {
    onLoad,
    onShareAppMessage,
    onShareTimeline,
    onUnload,
} from "@dcloudio/uni-app";
import {
    getPublicSpendRequest,
    reportPublicSpendRequest,
    removeSpendImage,
    votePublicSpendRequest,
    type SpendReasonTag,
    type SpendReportReason,
    type SpendRequestView,
    type SpendStatus,
} from "@/utils/spend-cloud";
import {
    REASON_TAG_OPTIONS,
    PUBLIC_STATUS_LABELS,
    anonymousAliasTone,
    publicCategoryLabel,
    reasonTagLabel,
    remainingLabel,
} from "@/utils/spend-format";
import SpendImageGallery from "@/components/spend-image-gallery.vue";
import SpendResultReminder from "@/components/spend-result-reminder.vue";

const REPORT_OPTIONS: Array<{
    label: string;
    reason: SpendReportReason;
}> = [
    { label: "包含隐私信息", reason: "privacy" },
    { label: "内容令人不适", reason: "offensive" },
    { label: "广告或引流", reason: "spam" },
    { label: "其他问题", reason: "other" },
];

const requestId = ref("");
const request = ref<SpendRequestView | null>(null);
const loading = ref(true);
const error = ref("");
const reasonTag = ref<SpendReasonTag | "">("");
const voting = ref(false);
const now = ref(Date.now());
const showTags = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;

const statusClass = computed(() =>
    request.value ? `status-${request.value.status}` : "",
);
const totalVotes = computed(() =>
    request.value ? request.value.yesCount + request.value.noCount : 0,
);
const tagTotal = computed(() =>
    request.value
        ? request.value.tagSummary.reduce((sum, item) => sum + item.count, 0)
        : 0,
);
const remainingText = computed(() =>
    request.value ? remainingLabel(request.value.expiresAtMs, now.value) : "",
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
const reasonTagRows = computed(() => {
    const rows: Array<(typeof REASON_TAG_OPTIONS)[number][]> = [];
    for (let index = 0; index < REASON_TAG_OPTIONS.length; index += 2) {
        rows.push(REASON_TAG_OPTIONS.slice(index, index + 2));
    }
    return rows;
});
const verdictTitle = computed(() => {
    if (!request.value) return "";
    const map: Record<SpendStatus, string> = {
        pending: "大厅正在等结论",
        approved: "大家说，可以",
        rejected: "大家说，先再想想",
        undecided: "这次没等到结论",
        revoked: "这条样本已收回",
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
    return `最终票数：可以 ${request.value.yesCount} / 再想想 ${request.value.noCount}`;
});

async function load() {
    loading.value = true;
    error.value = "";
    try {
        request.value = await getPublicSpendRequest(requestId.value);
    } catch (err) {
        request.value = null;
        error.value =
            err instanceof Error ? err.message : "加载失败，请稍后重试";
    } finally {
        loading.value = false;
    }
}

async function submitVote(vote: "yes" | "no") {
    if (voting.value || !request.value) return;
    voting.value = true;
    try {
        request.value = await votePublicSpendRequest({
            requestId: request.value.id,
            vote,
            reasonTag: reasonTag.value,
        });
        uni.showToast({ title: "你的想法已记录", icon: "success" });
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

function reportSample() {
    if (!request.value) return;
    uni.showActionSheet({
        itemList: REPORT_OPTIONS.map((option) => option.label),
        success: async (result) => {
            const target = request.value;
            if (!target) return;
            const option = REPORT_OPTIONS[result.tapIndex];
            if (!option) return;
            try {
                const outcome = await reportPublicSpendRequest({
                    requestId: target.id,
                    reason: option.reason,
                });
                uni.showToast({
                    title: outcome.hidden
                        ? "已收到举报，内容已隐藏"
                        : "举报已收到",
                    icon: "none",
                });
                if (outcome.hidden) {
                    setTimeout(backToSquare, 700);
                }
            } catch (err) {
                uni.showToast({
                    title:
                        err instanceof Error ? err.message : "举报失败，请重试",
                    icon: "none",
                });
            }
        },
    });
}

function goCreate() {
    uni.navigateTo({ url: "/pages/spend-create/index" });
}

function previewImage(index: number) {
    if (!request.value) return;
    const urls = request.value.images.map((image) => image.fileId);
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

function backToSquare() {
    uni.switchTab({ url: "/pages/spend/index" });
}

function formatDate(ms: number) {
    const date = new Date(ms);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
}

onLoad((query) => {
    requestId.value = String(query?.requestId || "");
    if (!/^[a-f0-9]{32}$/.test(requestId.value)) {
        loading.value = false;
        error.value = "公开样本不存在或已隐藏";
        return;
    }
    void load();
    timer = setInterval(() => {
        now.value = Date.now();
    }, 30000);
});

onUnload(() => {
    if (timer) clearInterval(timer);
});

onShareAppMessage(() => ({
    title: "来听劝大厅，看看这件事该不该做？",
    path: request.value
        ? `/pages/spend-public/index?requestId=${encodeURIComponent(request.value.id)}`
        : "/pages/spend/index",
}));

onShareTimeline(() => ({
    title: "来听劝大厅，看看这件事该不该做？",
    query: request.value
        ? `requestId=${encodeURIComponent(request.value.id)}`
        : "",
}));
</script>

<style>
page {
    background: #f9f8f6;
}
</style>

<style scoped>
.public-page {
    min-height: 100vh;
    padding: 40rpx 48rpx 80rpx;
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
    color: #817a72;
    font-size: 24rpx;
    text-align: center;
}

.error-card {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
}

.error-code {
    color: #cc4b37;
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
}

.back-button {
    padding: 22rpx;
    background: #1a1a1a;
    color: #fffaf3;
    font-weight: 900;
}

.masthead {
    padding-top: 16rpx;
    border-top: 4rpx solid #1a1a1a;
}

.masthead-top,
.vote-board-head,
.vote-counts {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.masthead-kicker {
    color: #77716a;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 3rpx;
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
    color: #817a72;
}

.author-line {
    display: flex;
    align-items: center;
    gap: 14rpx;
    margin-top: 22rpx;
}

.anon-avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64rpx;
    height: 64rpx;
    border: 2rpx solid #1a1a1a;
    font-size: 21rpx;
    font-weight: 950;
}

.tone-0 {
    background: #ffd9cd;
}

.tone-1 {
    background: #ffe9a8;
}

.tone-2 {
    background: #cbe9db;
}

.tone-3 {
    background: #cfe0ff;
}

.tone-4 {
    background: #ead7ff;
}

.author-name {
    display: block;
    font-size: 21rpx;
    font-weight: 900;
}

.author-meta {
    display: block;
    margin-top: 4rpx;
    color: #908981;
    font-size: 18rpx;
}

.masthead-title {
    display: block;
    margin-top: 24rpx;
    font-size: 56rpx;
    font-weight: 950;
    line-height: 1.15;
}

.masthead-rule {
    height: 4rpx;
    margin-top: 20rpx;
    background: #1a1a1a;
}

.price-line {
    display: flex;
    align-items: baseline;
    padding: 28rpx 0 22rpx;
}

.price-symbol {
    color: #cc4b37;
    font-size: 36rpx;
    font-weight: 900;
}

.price-value {
    margin-left: 8rpx;
    font-size: 70rpx;
    font-weight: 950;
}

.no-cost-line {
    padding: 26rpx 0 20rpx;
    color: #817a72;
    font-size: 22rpx;
    font-weight: 800;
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
    font-size: 31rpx;
    font-weight: 950;
}

.verdict-sub {
    color: #77716a;
    font-size: 20rpx;
}

.vote-board,
.statement-card,
.vote-panel {
    margin-top: 28rpx;
    padding: 24rpx 26rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
}

.vote-board {
    border-style: dashed;
    background: #f2eee9;
}

.vote-board-head {
    font-size: 22rpx;
    font-weight: 900;
}

.vote-progress {
    height: 12rpx;
    margin-top: 16rpx;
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
    margin-top: 18rpx;
    color: #746e68;
    font-size: 19rpx;
}

.tag-summary-toggle {
    display: flex;
    justify-content: space-between;
    margin-top: 18rpx;
    padding-top: 14rpx;
    border-top: 1rpx dashed #bbb3aa;
    font-size: 19rpx;
    font-weight: 900;
}

.tag-summary-badge {
    min-width: 32rpx;
    padding: 3rpx 9rpx;
    background: #cc4b37;
    color: #fff;
    font-size: 17rpx;
    text-align: center;
}

.tag-summary-panel {
    margin-top: 14rpx;
    padding: 14rpx 16rpx;
    background: #fff;
}

.tag-summary-row {
    display: flex;
    justify-content: space-between;
    padding: 5rpx 0;
    color: #5e5953;
    font-size: 19rpx;
}

.tag-summary-count {
    color: #1a1a1a;
    font-weight: 900;
}

.statement-block {
    padding-bottom: 22rpx;
    margin-bottom: 22rpx;
    border-bottom: 1rpx dashed #c8c1b8;
}

.statement-block:last-child {
    padding-bottom: 0;
    margin-bottom: 0;
    border-bottom: 0;
}

.statement-label {
    display: block;
    color: #908981;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 2rpx;
}

.statement-copy {
    display: block;
    margin-top: 10rpx;
    font-size: 26rpx;
    font-weight: 600;
    line-height: 1.65;
}

.already-voted {
    margin-top: 24rpx;
    padding: 20rpx 24rpx;
    background: #eaf5ef;
    color: #247a56;
    font-size: 22rpx;
    font-weight: 800;
}

.vote-panel {
    box-shadow: 4rpx 4rpx 0 #cc4b37;
}

.vote-panel-title {
    display: block;
    font-size: 30rpx;
    font-weight: 950;
}

.vote-panel-sub {
    display: block;
    margin-top: 6rpx;
    color: #817a72;
    font-size: 19rpx;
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
    padding: 11rpx 12rpx;
    border: 1rpx solid #bbb3aa;
    color: #746e68;
    font-size: 19rpx;
    text-align: center;
}

.tag-chip:last-child {
    margin-right: 0;
}

.tag-chip.active {
    border-color: #1a1a1a;
    background: #1a1a1a;
    color: #fffaf3;
}

.vote-actions {
    display: flex;
    margin-top: 24rpx;
}

.vote-button {
    flex: 1;
    padding: 21rpx 0;
    border: 2rpx solid #1a1a1a;
    font-size: 24rpx;
    font-weight: 950;
    text-align: center;
}

.vote-button + .vote-button {
    margin-left: 16rpx;
}

.vote-button.reject {
    background: #fff;
    color: #a33325;
}

.vote-button.approve {
    background: #cc4b37;
    color: #fff;
}

.next-sample-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20rpx;
    margin-top: 30rpx;
    padding: 24rpx 26rpx;
    background: #1a1a1a;
    color: #fffaf3;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
}

.next-title {
    display: block;
    font-size: 25rpx;
    font-weight: 950;
}

.next-copy {
    display: block;
    margin-top: 6rpx;
    color: #bbb3aa;
    font-size: 18rpx;
}

.next-action {
    flex-shrink: 0;
    padding: 14rpx 18rpx;
    border: 2rpx solid #fffaf3;
    background: #cc4b37;
    font-size: 20rpx;
    font-weight: 900;
}

.report-row {
    margin-top: 28rpx;
    color: #999188;
    font-size: 18rpx;
    text-align: right;
    text-decoration: underline;
}

.footnote {
    margin-top: 36rpx;
    color: #9c958d;
    font-size: 18rpx;
    text-align: center;
}
</style>
