<template>
    <view class="spend-page">
        <view class="masthead">
            <view class="masthead-top">
                <text class="masthead-kicker">内耗实验室 · 听劝计划</text>
                <text class="masthead-tag">FRIENDS ONLY</text>
            </view>
            <text class="masthead-title">冲动观察舱</text>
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
                :class="{ active: activeTab === 'square' }"
                @click="switchMode('square')"
            >
                大家怎么选
            </view>
            <view
                class="mode-item"
                :class="{ active: activeTab === 'mine' }"
                @click="switchMode('mine')"
            >
                我的
            </view>
        </view>

        <view v-if="activeTab === 'square'" class="square-panel">
            <view class="square-intro">
                <text class="square-title">大家怎么选</text>
                <text class="square-count">{{ publicRequests.length }} 条</text>
            </view>

            <scroll-view class="category-scroll" scroll-x>
                <view class="category-row">
                    <view
                        class="category-chip"
                        :class="{ active: selectedPublicCategory === '' }"
                        @click="selectPublicCategory('')"
                    >
                        全部
                    </view>
                    <view
                        v-for="category in PUBLIC_CATEGORY_OPTIONS"
                        :key="category.value"
                        class="category-chip"
                        :class="{ active: selectedPublicCategory === category.value }"
                        @click="selectPublicCategory(category.value)"
                    >
                        {{ category.label }}
                    </view>
                </view>
            </scroll-view>

            <view v-if="publicLoading" class="state-card">
                <text>正在打开广场……</text>
            </view>
            <view v-else-if="publicError" class="state-card state-card-error">
                <text>{{ publicError }}</text>
                <text class="retry-link" @click="loadPublic">重新加载</text>
            </view>
            <view v-else-if="publicRequests.length === 0" class="empty-card">
                <PetMascot
                    :visual="petTeam.lead.visual"
                    variant="companion"
                    :size="92"
                    action="sleep"
                    class="empty-pet"
                />
                <text class="empty-title">广场还没有内容</text>
                <text class="empty-copy">发起第一张选择卡，让大家一起看看。</text>
            </view>
            <view v-else class="public-list">
                <view
                    v-for="item in publicRequests"
                    :key="item.id"
                    class="public-card"
                    @click="openPublicDetail(item)"
                >
                    <view class="public-author">
                        <text class="public-alias">
                            匿名参与者 {{ item.anonymousAlias }}
                        </text>
                        <text class="public-meta">
                            {{ publicCategoryText(item.publicCategory) }} ·
                            {{ remainingLabel(item.expiresAtMs) }}
                        </text>
                    </view>
                    <view v-if="item.images.length > 0" class="request-image">
                        <image
                            :src="item.images[0].url || item.images[0].fileId"
                            mode="aspectFill"
                        />
                    </view>
                    <text class="public-title">{{ item.productName }}</text>
                    <text class="public-reason">{{ item.reason }}</text>
                    <view class="public-foot">
                        <text class="public-vote yes">可以 {{ item.yesCount }}</text>
                        <text class="public-vote no">再想想 {{ item.noCount }}</text>
                        <text class="public-arrow">→</text>
                    </view>
                </view>
            </view>
        </view>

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
                <PetMascot
                    :visual="petTeam.lead.visual"
                    variant="companion"
                    :size="92"
                    action="sleep"
                    class="empty-pet"
                />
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
                    <view v-if="item.images.length > 0" class="request-image">
                        <image
                            :src="item.images[0].url || item.images[0].fileId"
                            mode="aspectFill"
                        />
                        <text v-if="item.images.length > 1" class="image-more">
                            ...
                        </text>
                    </view>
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
    listPublicSpendRequests,
    type SpendPublicCategory,
    type SpendRequestView,
    type SpendStatus,
} from "@/utils/spend-cloud";
import {
    PUBLIC_CATEGORY_OPTIONS,
    STATUS_LABELS,
    remainingLabel,
} from "@/utils/spend-format";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import PetMascot from "@/components/pet-mascot.vue";

const requests = ref<SpendRequestView[]>([]);
const publicRequests = ref<SpendRequestView[]>([]);
const loading = ref(false);
const error = ref("");
const publicLoading = ref(false);
const publicError = ref("");
const selectedPublicCategory = ref<SpendPublicCategory | "">("");
const activeTab = ref<"square" | "mine">("square");
const petTeam = getDailyPetTeam();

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

async function loadPublic() {
    publicLoading.value = true;
    publicError.value = "";
    try {
        publicRequests.value = await listPublicSpendRequests(
            selectedPublicCategory.value || undefined,
        );
    } catch (err) {
        publicRequests.value = [];
        publicError.value =
            err instanceof Error ? err.message : "加载失败，请重试";
    } finally {
        publicLoading.value = false;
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

function openPublicDetail(item: SpendRequestView) {
    uni.navigateTo({
        url: `/pages/spend-public/index?requestId=${encodeURIComponent(item.id)}`,
    });
}

function publicCategoryText(category: SpendPublicCategory | null) {
    return (
        PUBLIC_CATEGORY_OPTIONS.find((item) => item.value === category)?.label ||
        "其他"
    );
}

function switchMode(nextMode: "square" | "mine") {
    activeTab.value = nextMode;
    if (nextMode === "mine") void load();
}

function selectPublicCategory(category: SpendPublicCategory | "") {
    selectedPublicCategory.value = category;
    void loadPublic();
}

async function refreshCurrent() {
    if (activeTab.value === "square") {
        await loadPublic();
    } else {
        await load();
    }
    uni.stopPullDownRefresh();
}

onShow(() => {
    if (activeTab.value === "square") {
        void loadPublic();
    } else {
        void load();
    }
});
onPullDownRefresh(refreshCurrent);

onShareAppMessage(() => ({
    title: "有件事拿不准？来听劝观察舱，让朋友帮你看看",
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

.square-panel {
    margin-top: 26rpx;
}

.square-intro {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    padding-bottom: 16rpx;
    border-bottom: 2rpx solid #1a1a1a;
}

.square-title {
    font-size: 32rpx;
    font-weight: 900;
}

.square-count {
    color: #817a72;
    font-size: 19rpx;
}

.category-scroll {
    width: 100%;
    margin: 18rpx 0 4rpx;
    white-space: nowrap;
}

.category-row {
    display: inline-flex;
    gap: 10rpx;
}

.category-chip {
    padding: 10rpx 20rpx;
    border: 1rpx solid #c7c1b9;
    border-radius: 999rpx;
    background: #fff;
    color: #746e68;
    font-size: 19rpx;
    font-weight: 700;
}

.category-chip.active {
    border-color: #1a1a1a;
    background: #1a1a1a;
    color: #fffaf3;
}

.public-list {
    display: flex;
    flex-direction: column;
    gap: 18rpx;
    margin-top: 18rpx;
}

.public-card {
    padding: 24rpx 26rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.public-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}

.public-author {
    display: flex;
    flex-direction: column;
    gap: 4rpx;
}

.public-alias {
    font-size: 20rpx;
    font-weight: 900;
}

.public-meta {
    color: #908981;
    font-size: 17rpx;
}

.public-title {
    display: block;
    margin-top: 18rpx;
    font-size: 30rpx;
    font-weight: 900;
    line-height: 1.35;
}

.public-reason {
    display: -webkit-box;
    margin-top: 8rpx;
    overflow: hidden;
    color: #5e5953;
    font-size: 21rpx;
    line-height: 1.55;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
}

.public-foot {
    display: flex;
    align-items: center;
    gap: 10rpx;
    margin-top: 18rpx;
    padding-top: 14rpx;
    border-top: 1rpx dashed #c8c1b8;
}

.public-vote {
    padding: 6rpx 12rpx;
    border-radius: 999rpx;
    font-size: 17rpx;
    font-weight: 800;
}

.public-vote.yes {
    background: #eaf7ef;
    color: #247a56;
}

.public-vote.no {
    background: #fff0ec;
    color: #a33325;
}

.public-arrow {
    margin-left: auto;
    font-size: 26rpx;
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

.empty-title {
    display: block;
    margin-top: 18rpx;
    color: #1a1a1a;
    font-size: 28rpx;
    font-weight: 900;
}

.empty-pet {
    margin: 0 auto 16rpx;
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

.request-image {
    position: relative;
    width: 100%;
    height: 220rpx;
    margin-bottom: 20rpx;
    overflow: hidden;
    border: 1rpx solid #c8c1b8;
    background: #f2eee9;
}

.request-image image {
    width: 100%;
    height: 100%;
}

.image-more {
    position: absolute;
    right: 10rpx;
    bottom: 10rpx;
    padding: 4rpx 9rpx;
    background: rgba(26, 26, 26, 0.82);
    color: #fff;
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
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
