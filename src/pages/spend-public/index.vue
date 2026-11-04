<template>
    <view class="public-page">
        <view v-if="loading" class="state-card">
            <text>加载中</text>
        </view>

        <view v-else-if="error" class="state-card error-card">
            <text class="error-code">暂不可见</text>
            <text>{{ error }}</text>
            <view class="back-button" @click="backToSquare">返回大家怎么选</view>
        </view>

        <template v-else-if="request">
            <view class="page-head">
                <view class="eyebrow-row">
                    <text class="eyebrow">听人劝</text>
                    <text class="page-date">{{ formatDate(request.createdAtMs) }}</text>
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
                            匿名参与者 · {{ request.anonymousAlias }}
                        </text>
                        <text class="author-meta">
                            {{ publicCategoryLabel(request.publicCategory) }}
                        </text>
                    </view>
                </view>
            </view>

            <view class="question-card">
                <text class="question-title">{{ request.productName }}</text>
                <view v-if="request.priceCents > 0" class="budget-line">
                    <text class="budget-label">预算</text>
                    <text class="budget-value">¥ {{ request.priceLabel }}</text>
                </view>
            </view>

            <SpendImageGallery
                v-if="request.images.length > 0"
                :images="request.images"
                :can-remove="request.isOwner"
                @preview="previewImage"
                @remove="removeImage"
            />

            <view class="result-card" :class="statusClass">
                <view class="result-head">
                    <PetMascot
                        :visual="petTeam.lead.visual"
                        variant="badge"
                        :size="50"
                        :action="spendPetAction"
                        class="result-pet"
                    />
                    <view class="result-copy">
                        <text class="result-title">{{ verdictTitle }}</text>
                        <text class="result-sub">{{ verdictSub }}</text>
                    </view>
                    <text class="result-progress">{{ voteProgressText }}</text>
                </view>
                <view v-if="request.minVotes > 0" class="vote-progress">
                    <view
                        class="vote-progress-fill"
                        :style="{ width: voteProgressPercent + '%' }"
                    ></view>
                </view>
                <view class="result-stats">
                    <view class="result-stat">
                        <text class="result-stat-value">{{ request.yesCount }}</text>
                        <text class="result-stat-label">可以</text>
                    </view>
                    <view class="result-stat">
                        <text class="result-stat-value">{{ request.noCount }}</text>
                        <text class="result-stat-label">再想想</text>
                    </view>
                    <view class="result-stat result-stat-time">
                        <text class="result-stat-value">{{ remainingText }}</text>
                        <text class="result-stat-label">时间</text>
                    </view>
                </view>
                <view
                    v-if="tagTotal > 0"
                    class="tag-summary-toggle"
                    @click="showTags = !showTags"
                >
                    <text>{{ showTags ? "收起已选原因" : "查看已选原因" }}</text>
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

            <SpendResultReminder
                v-if="request.isOwner && request.status === 'pending'"
                :request-id="request.id"
            />

            <view class="statement-card">
                <text class="statement-label">发起人的想法</text>
                <text class="statement-copy">{{ request.reason }}</text>
                <view v-if="request.alternative" class="alternative-block">
                    <text class="alternative-label">另一个选项</text>
                    <text class="alternative-copy">{{ request.alternative }}</text>
                </view>
            </view>

            <view v-if="request.myVote" class="already-voted">
                <text class="already-voted-label">你的选择</text>
                <text class="already-voted-value">
                    {{ request.myVote === "yes" ? "可以" : "再想想" }}
                </text>
            </view>

            <view v-else-if="request.canVote" class="vote-panel">
                <text class="vote-panel-title">帮 TA 选一个</text>
                <text class="vote-panel-sub">先选原因，再给出你的判断。</text>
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
                <text class="next-title">你也有拿不准的事？</text>
                <view class="next-action" @click="goCreate">
                    <text>发布一条</text>
                    <text class="next-arrow">→</text>
                </view>
            </view>

            <view v-if="!request.isOwner" class="report-row">
                <text @click="reportSample">内容不合适？举报</text>
            </view>

            <view class="footnote">
                <text>选择结果仅供娱乐参考。</text>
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
    anonymousAliasTone,
    publicCategoryLabel,
    reasonTagLabel,
    remainingLabel,
} from "@/utils/spend-format";
import SpendImageGallery from "@/components/spend-image-gallery.vue";
import SpendResultReminder from "@/components/spend-result-reminder.vue";
import PetMascot from "@/components/pet-mascot.vue";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import type { PetAction } from "@/data/desktop-pets";

const REPORT_OPTIONS: Array<{
    label: string;
    reason: SpendReportReason;
}> = [
    { label: "涉及个人隐私", reason: "privacy" },
    { label: "含不友善内容", reason: "offensive" },
    { label: "广告或导流", reason: "spam" },
    { label: "其他不适宜内容", reason: "other" },
];

const requestId = ref("");
const request = ref<SpendRequestView | null>(null);
const loading = ref(true);
const error = ref("");
const reasonTag = ref<SpendReasonTag | "">("");
const voting = ref(false);
const now = ref(Date.now());
const showTags = ref(false);
const petTeam = getDailyPetTeam();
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
        pending: totalVotes.value > 0 ? "还在收集意见" : "等待第一票",
        approved: "大家更倾向「可以」",
        rejected: "大家更倾向「再想想」",
        undecided: "两种选择打成平手",
        revoked: "发起人已隐藏这条内容",
    };
    return map[request.value.status];
});
const verdictSub = computed(() => {
    if (!request.value) return "";
    if (request.value.status === "pending") {
        if (request.value.minVotes === 0) {
            return `已有 ${totalVotes.value} 票，到期后看多数意见`;
        }
        return `还差 ${Math.max(
            0,
            request.value.minVotes - totalVotes.value,
        )} 票形成结论`;
    }
    return "这项选择已经结束";
});

const spendPetAction = computed<PetAction>(() => {
    const status = request.value?.status;
    if (status === "approved") return "happy";
    if (status === "rejected") return "shy";
    if (status === "revoked") return "sleep";
    if (status === "pending") return "wave";
    return "idle";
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
        uni.showToast({ title: "选择已记录", icon: "success" });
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
                        ? "举报已提交，内容已隐藏"
                        : "举报已提交，我们会进行核验",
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
        error.value = "这条内容不存在或已不可见";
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
    title: "这道选择题，你会怎么选？",
    path: request.value
        ? `/pages/spend-public/index?requestId=${encodeURIComponent(request.value.id)}`
        : "/pages/spend/index",
}));

onShareTimeline(() => ({
    title: "这道选择题，你会怎么选？",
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
    padding: 30rpx 32rpx 72rpx;
    background: #f5f1ea;
    color: #24201c;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.state-card {
    margin-top: 160rpx;
    padding: 48rpx 32rpx;
    border: 1rpx solid #e8e0d5;
    border-radius: 28rpx;
    background: #fffdf9;
    color: #857c73;
    font-size: 24rpx;
    text-align: center;
}

.error-card {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
}

.error-code {
    color: #c65f48;
    font-size: 18rpx;
    font-weight: 500;
    letter-spacing: 2rpx;
}

.back-button {
    margin-top: 8rpx;
    padding: 20rpx;
    border-radius: 999rpx;
    background: #29231e;
    color: #fffdf9;
    font-size: 22rpx;
    font-weight: 500;
}

.page-head {
    padding: 4rpx 4rpx 0;
}

.eyebrow-row,
.author-line,
.result-head,
.result-stats,
.tag-summary-toggle,
.next-sample-card,
.already-voted {
    display: flex;
    align-items: center;
}

.eyebrow-row {
    justify-content: space-between;
    color: #8d8379;
    font-size: 19rpx;
}

.eyebrow {
    color: #c65f48;
    letter-spacing: 2rpx;
}

.page-date {
    font-variant-numeric: tabular-nums;
}

.author-line {
    gap: 18rpx;
    margin-top: 18rpx;
}

.anon-avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 58rpx;
    height: 58rpx;
    border-radius: 18rpx;
    font-size: 19rpx;
    font-weight: 500;
}

.tone-0 {
    background: #f8d8cd;
}

.tone-1 {
    background: #f8e6b9;
}

.tone-2 {
    background: #d7eadf;
}

.tone-3 {
    background: #dce7f7;
}

.tone-4 {
    background: #e9dff2;
}

.author-name {
    display: block;
    font-size: 22rpx;
    font-weight: 500;
}

.author-meta {
    display: block;
    margin-top: 5rpx;
    color: #92887e;
    font-size: 18rpx;
}

.question-card {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
    margin-top: 28rpx;
    padding: 32rpx;
    border: 1rpx solid #e8e0d5;
    border-radius: 30rpx;
    background: #fffdf9;
}

.question-title {
    font-size: 50rpx;
    font-weight: 600;
    line-height: 1.32;
    word-break: break-word;
}

.budget-line {
    display: flex;
    align-items: baseline;
    gap: 12rpx;
}

.budget-label {
    color: #9b9187;
    font-size: 19rpx;
}

.budget-value {
    color: #c65f48;
    font-size: 28rpx;
    font-weight: 500;
}

.result-card,
.statement-card,
.vote-panel {
    margin-top: 24rpx;
    padding: 30rpx;
    border: 1rpx solid #e8e0d5;
    border-radius: 28rpx;
    background: #fffdf9;
}

.result-card {
    background: #eee8df;
}

.result-head {
    justify-content: space-between;
    align-items: flex-start;
    gap: 24rpx;
}

.result-pet {
    flex-shrink: 0;
}

.result-copy {
    flex: 1;
    min-width: 0;
}

.result-title {
    display: block;
    font-size: 30rpx;
    font-weight: 500;
    line-height: 1.4;
}

.result-sub {
    display: block;
    margin-top: 7rpx;
    color: #80766c;
    font-size: 20rpx;
    line-height: 1.5;
}

.result-progress {
    flex-shrink: 0;
    padding: 8rpx 16rpx;
    border-radius: 999rpx;
    background: rgba(255, 253, 249, 0.76);
    color: #665d54;
    font-size: 19rpx;
}

.vote-progress {
    height: 10rpx;
    margin-top: 24rpx;
    overflow: hidden;
    border-radius: 999rpx;
    background: #dcd3c8;
}

.vote-progress-fill {
    height: 100%;
    border-radius: inherit;
    background: #c65f48;
    transition: width 180ms ease;
}

.result-stats {
    gap: 12rpx;
    margin-top: 22rpx;
}

.result-stat {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4rpx;
    min-width: 0;
    padding: 17rpx 18rpx;
    border-radius: 18rpx;
    background: rgba(255, 253, 249, 0.7);
}

.result-stat-time {
    flex: 1.35;
}

.result-stat-value {
    overflow: hidden;
    color: #3f3933;
    font-size: 22rpx;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.result-stat-label {
    color: #978d83;
    font-size: 17rpx;
}

.tag-summary-toggle {
    justify-content: space-between;
    margin-top: 20rpx;
    padding-top: 18rpx;
    border-top: 1rpx solid rgba(120, 108, 96, 0.16);
    color: #746a61;
    font-size: 19rpx;
}

.tag-summary-badge {
    min-width: 32rpx;
    padding: 3rpx 10rpx;
    border-radius: 999rpx;
    background: #d9cec2;
    color: #5f554c;
    font-size: 17rpx;
    text-align: center;
}

.tag-summary-panel {
    margin-top: 16rpx;
    padding: 16rpx 18rpx;
    border-radius: 18rpx;
    background: rgba(255, 253, 249, 0.72);
}

.tag-summary-row {
    display: flex;
    justify-content: space-between;
    padding: 6rpx 0;
    color: #645c54;
    font-size: 19rpx;
}

.tag-summary-count {
    color: #3f3933;
}

.statement-label {
    display: block;
    color: #9b9187;
    font-size: 18rpx;
    letter-spacing: 1rpx;
}

.statement-copy {
    display: block;
    margin-top: 14rpx;
    color: #39332d;
    font-size: 28rpx;
    line-height: 1.75;
    white-space: pre-wrap;
}

.alternative-block {
    margin-top: 26rpx;
    padding: 22rpx 24rpx;
    border-radius: 20rpx;
    background: #f7f2eb;
}

.alternative-label {
    display: block;
    color: #9b9187;
    font-size: 18rpx;
}

.alternative-copy {
    display: block;
    margin-top: 8rpx;
    color: #4f4740;
    font-size: 24rpx;
    line-height: 1.65;
    white-space: pre-wrap;
}

.already-voted {
    justify-content: space-between;
    margin-top: 24rpx;
    padding: 22rpx 26rpx;
    border-radius: 22rpx;
    background: #e3f0e8;
    color: #476756;
}

.already-voted-label {
    font-size: 20rpx;
}

.already-voted-value {
    font-size: 23rpx;
    font-weight: 500;
}

.vote-panel {
    background: #fbf7f1;
}

.vote-panel-title {
    display: block;
    font-size: 31rpx;
    font-weight: 500;
}

.vote-panel-sub {
    display: block;
    margin-top: 8rpx;
    color: #8b8177;
    font-size: 20rpx;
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
    margin-right: 10rpx;
    box-sizing: border-box;
    padding: 15rpx 12rpx;
    border: 1rpx solid #ded5ca;
    border-radius: 999rpx;
    background: #fffdf9;
    color: #746a61;
    font-size: 19rpx;
    text-align: center;
}

.tag-chip:last-child {
    margin-right: 0;
}

.tag-chip.active {
    border-color: #dba08f;
    background: #f6ddd5;
    color: #9d4937;
}

.vote-actions {
    display: flex;
    margin-top: 24rpx;
}

.vote-button {
    flex: 1;
    padding: 22rpx 0;
    border: 1rpx solid #ded5ca;
    border-radius: 999rpx;
    font-size: 24rpx;
    font-weight: 500;
    text-align: center;
}

.vote-button + .vote-button {
    margin-left: 16rpx;
}

.vote-button.reject {
    background: #fffdf9;
    color: #8d5143;
}

.vote-button.approve {
    border-color: #29231e;
    background: #29231e;
    color: #fff;
}

.next-sample-card {
    justify-content: space-between;
    gap: 20rpx;
    margin-top: 28rpx;
    padding: 24rpx 28rpx;
    border: 1rpx solid #e2d9ce;
    border-radius: 24rpx;
    background: rgba(255, 253, 249, 0.62);
}

.next-title {
    flex: 1;
    min-width: 0;
    color: #645b53;
    font-size: 21rpx;
}

.next-action {
    display: flex;
    align-items: center;
    gap: 8rpx;
    flex-shrink: 0;
    padding: 12rpx 18rpx;
    border-radius: 999rpx;
    background: #f0e5dc;
    color: #a84d39;
    font-size: 20rpx;
    font-weight: 500;
}

.next-arrow {
    font-size: 24rpx;
}

.report-row {
    margin-top: 24rpx;
    color: #a0968c;
    font-size: 18rpx;
    text-align: right;
    text-decoration: underline;
}

.footnote {
    margin-top: 34rpx;
    color: #aaa096;
    font-size: 18rpx;
    text-align: center;
}
</style>
