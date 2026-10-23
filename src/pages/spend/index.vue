<template>
    <view class="spend-page">
        <view class="masthead">
            <view class="masthead-top">
                <text class="masthead-kicker">内耗实验室 · 听劝计划</text>
                <text class="masthead-tag">FRIENDS ONLY</text>
            </view>
            <text class="masthead-title">听劝观察舱</text>
            <view class="masthead-rule"></view>
        </view>

        <view class="hero">
            <text class="hero-copy">先别急着决定。</text>
            <text class="hero-copy hero-copy-muted">听听大家怎么说。</text>
            <text class="hero-note">24 小时 · 自选 3 票 / 10 票 / 不限 · 自己不能投</text>
        </view>

        <view class="create-button" @click="goCreate">
            <text class="create-button-main">把这件事放进观察舱</text>
            <text class="create-button-arrow">→</text>
        </view>

        <view class="mode-switch">
            <view
                class="mode-item"
                :class="{ active: mode === 'square' }"
                @click="switchMode('square')"
            >
                听劝大厅
            </view>
            <view
                class="mode-item"
                :class="{ active: mode === 'mine' }"
                @click="switchMode('mine')"
            >
                我的
            </view>
        </view>

        <SpendSquare v-if="mode === 'square'" ref="squareRef" />

        <view v-else class="mine-panel">
            <view class="section-head">
                <text class="section-title">我放进舱里的</text>
                <text class="section-count">{{ requests.length }}</text>
            </view>

            <view v-if="loading" class="state-card">
                <text>正在打开观察舱……</text>
            </view>

            <view v-else-if="error" class="state-card state-card-error">
                <text>{{ error }}</text>
                <text class="retry-link" @click="load">重新加载</text>
            </view>

            <view v-else-if="requests.length === 0" class="empty-card">
                <text class="empty-mark">?</text>
                <text class="empty-title">观察舱还空着</text>
                <text class="empty-copy">下次拿不准要不要做，先把这件事放进来。</text>
            </view>

            <view v-else class="request-list">
                <view
                    v-for="item in requests"
                    :key="item.id"
                    class="request-card"
                    @click="openDetail(item)"
                >
                    <view class="request-top">
                        <text class="request-name">{{ item.productName }}</text>
                        <text v-if="item.priceCents > 0" class="request-price">
                            ¥{{ item.priceLabel }}
                        </text>
                        <text v-else class="request-price no-cost">无金额</text>
                    </view>
                    <view class="request-meta">
                        <text class="status-pill" :class="statusClass(item.status)">
                            {{ statusText(item.status) }}
                        </text>
                        <text class="request-votes">
                            {{ item.yesCount }} 说可以 / {{ item.noCount }} 说再想想
                        </text>
                    </view>
                    <view class="request-foot">
                        <text>{{ remainingLabel(item.expiresAtMs) }}</text>
                        <text class="request-arrow">→</text>
                    </view>
                </view>
            </view>
        </view>

        <view class="footnote">
            <text>娱乐性听劝工具 · 不构成专业建议</text>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import {
    onPullDownRefresh,
    onShareAppMessage,
    onShareTimeline,
    onShow,
} from "@dcloudio/uni-app";
import {
    listMySpendRequests,
    type SpendRequestView,
    type SpendStatus,
} from "@/utils/spend-cloud";
import { STATUS_LABELS, remainingLabel } from "@/utils/spend-format";
import SpendSquare from "@/components/spend-square.vue";

const requests = ref<SpendRequestView[]>([]);
const loading = ref(false);
const error = ref("");
const mode = ref<"square" | "mine">("square");
const squareRef = ref<{ refresh: () => Promise<void> } | null>(null);

async function load() {
    loading.value = true;
    error.value = "";
    try {
        requests.value = await listMySpendRequests();
    } catch (err) {
        error.value = err instanceof Error ? err.message : "加载失败，请重试";
    } finally {
        loading.value = false;
        uni.stopPullDownRefresh();
    }
}

function statusText(status: SpendStatus) {
    return STATUS_LABELS[status];
}

function statusClass(status: SpendStatus) {
    return `status-${status}`;
}

function goCreate() {
    uni.navigateTo({ url: "/pages/spend-create/index" });
}

function openDetail(item: SpendRequestView) {
    uni.navigateTo({
        url: `/pages/spend-detail/index?requestId=${encodeURIComponent(item.id)}`,
    });
}

function switchMode(nextMode: "square" | "mine") {
    mode.value = nextMode;
    if (nextMode === "mine") void load();
}

async function refreshCurrent() {
    if (mode.value === "square") {
        await squareRef.value?.refresh();
    } else {
        await load();
    }
    uni.stopPullDownRefresh();
}

onShow(() => {
    if (mode.value === "square") {
        void squareRef.value?.refresh();
    } else {
        void load();
    }
});
onPullDownRefresh(refreshCurrent);

onShareAppMessage(() => ({
    title: "有件事拿不准？来听劝大厅，让大家帮你看看",
    path: "/pages/spend/index",
}));

onShareTimeline(() => ({
    title: "有件事拿不准？先放进听劝观察舱",
}));
</script>

<style>
page {
    background: #f9f8f6;
}
</style>

<style scoped>
.spend-page {
    min-height: 100vh;
    padding: 40rpx 48rpx 72rpx;
    background: #f9f8f6;
    color: #1a1a1a;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.masthead {
    border-top: 4rpx solid #1a1a1a;
    padding-top: 16rpx;
}

.masthead-top,
.request-top,
.request-meta,
.request-foot,
.section-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.masthead-kicker,
.masthead-tag {
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 2rpx;
}

.masthead-kicker {
    color: #777;
}

.masthead-tag {
    color: #cc4b37;
}

.masthead-title {
    display: block;
    margin-top: 10rpx;
    font-size: 60rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    line-height: 1.1;
}

.masthead-rule {
    height: 4rpx;
    margin-top: 18rpx;
    background: #1a1a1a;
}

.hero {
    display: flex;
    flex-direction: column;
    padding: 44rpx 0 34rpx;
}

.hero-copy {
    font-size: 52rpx;
    font-weight: 900;
    line-height: 1.18;
}

.hero-copy-muted {
    color: #b8b5af;
}

.hero-note {
    margin-top: 18rpx;
    color: #777;
    font-size: 22rpx;
    letter-spacing: 1rpx;
}

.create-button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 28rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 5rpx 5rpx 0 #cc4b37;
}

.create-button:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}

.create-button-main {
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}

.create-button-arrow {
    color: #ff8a70;
    font-size: 36rpx;
}

.mode-switch {
    display: flex;
    margin-top: 28rpx;
    padding: 5rpx;
    border: 2rpx solid #1a1a1a;
    background: #f2eee9;
}

.mode-item {
    flex: 1;
    padding: 16rpx 0;
    color: #817a72;
    font-size: 23rpx;
    font-weight: 800;
    text-align: center;
}

.mode-item.active {
    background: #1a1a1a;
    box-shadow: 3rpx 3rpx 0 #cc4b37;
    color: #fffaf3;
}

.mine-panel {
    margin-top: 6rpx;
}

.section-head {
    margin: 48rpx 0 20rpx;
    padding-bottom: 12rpx;
    border-bottom: 2rpx solid #1a1a1a;
}

.section-title {
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}

.section-count {
    font-size: 22rpx;
    color: #777;
}

.state-card,
.empty-card {
    padding: 42rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    text-align: center;
    color: #777;
    font-size: 24rpx;
}

.state-card-error {
    color: #a33325;
}

.retry-link {
    display: block;
    margin-top: 16rpx;
    color: #cc4b37;
    font-weight: 800;
}

.empty-mark {
    display: block;
    color: #cc4b37;
    font-size: 72rpx;
    font-weight: 900;
    line-height: 1;
}

.empty-title {
    display: block;
    margin-top: 18rpx;
    color: #1a1a1a;
    font-size: 28rpx;
    font-weight: 900;
}

.empty-copy {
    display: block;
    margin-top: 10rpx;
    line-height: 1.6;
}

.request-list {
    display: flex;
    flex-direction: column;
    gap: 18rpx;
}

.request-card {
    padding: 26rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.request-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}

.request-name {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    font-weight: 900;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-price {
    margin-left: 20rpx;
    font-size: 28rpx;
    font-weight: 900;
}

.request-price.no-cost {
    color: #817a72;
    font-size: 18rpx;
    font-weight: 700;
}

.request-meta {
    margin-top: 18rpx;
    justify-content: flex-start;
    gap: 16rpx;
}

.status-pill {
    padding: 6rpx 12rpx;
    border: 1rpx solid currentColor;
    font-size: 19rpx;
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

.request-votes {
    color: #777;
    font-size: 20rpx;
}

.request-foot {
    margin-top: 20rpx;
    padding-top: 14rpx;
    border-top: 1rpx dashed #ccc;
    color: #888;
    font-size: 20rpx;
}

.request-arrow {
    color: #1a1a1a;
    font-size: 28rpx;
}

.footnote {
    margin-top: 56rpx;
    color: #999;
    font-size: 19rpx;
    text-align: center;
}
</style>
