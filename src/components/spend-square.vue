<template>
    <view class="square">
        <view class="square-intro">
            <view>
                <text class="square-kicker">PUBLIC CHECK-IN</text>
                <text class="square-title">听劝大厅</text>
            </view>
            <text class="square-count">{{ requests.length }} 条</text>
        </view>

        <scroll-view class="category-scroll" scroll-x>
            <view class="category-row">
                <view
                    class="category-chip"
                    :class="{ active: selectedCategory === '' }"
                    @click="selectCategory('')"
                >
                    全部
                </view>
                <view
                    v-for="category in PUBLIC_CATEGORY_OPTIONS"
                    :key="category.value"
                    class="category-chip"
                    :class="{ active: selectedCategory === category.value }"
                    @click="selectCategory(category.value)"
                >
                    {{ category.label }}
                </view>
            </view>
        </scroll-view>

        <view v-if="loading" class="square-state">
            <text class="state-mark">…</text>
            <text>正在把大家的样本搬过来</text>
        </view>

        <view v-else-if="error" class="square-state">
            <text class="state-mark">!</text>
            <text>{{ error }}</text>
            <text class="retry-link" @click="load">重新加载</text>
        </view>

        <view v-else-if="requests.length === 0" class="square-state empty">
            <text class="empty-icon">✦</text>
            <text class="empty-title">听劝大厅还在长出来</text>
            <text class="empty-copy">第一条公开样本，等你来放。</text>
            <view class="empty-action" @click="goCreate">我也放一条 →</view>
        </view>

        <view v-else class="square-list">
            <view
                v-for="item in requests"
                :key="item.id"
                class="square-card"
                @click="openItem(item)"
            >
                <view class="card-head">
                    <view class="anon">
                        <view
                            class="anon-avatar"
                            :class="
                                'tone-' +
                                anonymousAliasTone(item.anonymousAlias)
                            "
                        >
                            {{ item.anonymousAlias.slice(0, 2) }}
                        </view>
                        <view class="anon-copy">
                            <text class="anon-name">
                                匿名 {{ item.anonymousAlias }}
                            </text>
                            <text class="anon-meta">
                                {{ publicCategoryLabel(item.publicCategory) }}
                                ·
                                {{ remainingLabel(item.expiresAtMs) }}
                            </text>
                        </view>
                    </view>
                    <text class="card-status" :class="'status-' + item.status">
                        {{ PUBLIC_STATUS_LABELS[item.status] }}
                    </text>
                </view>

                <view v-if="item.images.length > 0" class="card-image">
                    <image
                        :src="item.images[0].fileId"
                        mode="aspectFill"
                    />
                    <text v-if="item.images.length > 1" class="image-more">
                        ...
                    </text>
                </view>

                <view class="card-main">
                    <text class="product-name">{{ item.productName }}</text>
                    <text v-if="item.priceCents > 0" class="product-price">
                        ¥{{ item.priceLabel }}
                    </text>
                    <text v-else class="product-price no-cost">无金额</text>
                </view>
                <text class="reason-copy">{{ item.reason }}</text>

                <view
                    v-if="item.tagSummary.length > 0"
                    class="reason-tags"
                >
                    <text
                        v-for="tag in item.tagSummary.slice(0, 2)"
                        :key="tag.tag"
                        class="reason-tag"
                    >
                        {{ reasonTagLabel(tag.tag) }} ×{{ tag.count }}
                    </text>
                </view>

                <view
                    class="self-vote"
                    :class="{
                        approved: item.myVote === 'yes',
                        rejected: item.myVote === 'no',
                    }"
                >
                    <text v-if="item.isOwner">你的样本</text>
                    <text v-else-if="item.myVote === 'yes'">
                        你投了：可以
                    </text>
                    <text v-else-if="item.myVote === 'no'">
                        你投了：再想想
                    </text>
                    <text v-else-if="item.status === 'pending'">
                        等你投票
                    </text>
                    <text v-else>本轮已结束</text>
                </view>

                <view class="card-foot">
                    <view class="vote-count-row">
                        <view class="vote-count-pill yes">
                            <text class="vote-count-emoji">👍</text>
                            <text class="vote-count-label">可以</text>
                            <text class="vote-count-number">
                                {{ item.yesCount }}
                            </text>
                        </view>
                        <view class="vote-count-pill no">
                            <text class="vote-count-emoji">🙅</text>
                            <text class="vote-count-label">不可以</text>
                            <text class="vote-count-number">
                                {{ item.noCount }}
                            </text>
                        </view>
                    </view>
                    <text class="card-arrow">→</text>
                </view>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import {
    listPublicSpendRequests,
    type SpendPublicCategory,
    type SpendRequestView,
} from "@/utils/spend-cloud";
import {
    PUBLIC_CATEGORY_OPTIONS,
    PUBLIC_STATUS_LABELS,
    anonymousAliasTone,
    publicCategoryLabel,
    reasonTagLabel,
    remainingLabel,
} from "@/utils/spend-format";

const requests = ref<SpendRequestView[]>([]);
const loading = ref(true);
const error = ref("");
const selectedCategory = ref<SpendPublicCategory | "">("");

async function load() {
    loading.value = true;
    error.value = "";
    try {
        requests.value = await listPublicSpendRequests(
            selectedCategory.value || undefined,
        );
    } catch (err) {
        requests.value = [];
        error.value = err instanceof Error ? err.message : "加载失败，请重试";
    } finally {
        loading.value = false;
    }
}

function selectCategory(category: SpendPublicCategory | "") {
    selectedCategory.value = category;
}

function openItem(item: SpendRequestView) {
    uni.navigateTo({
        url: `/pages/spend-public/index?requestId=${encodeURIComponent(item.id)}`,
    });
}

function goCreate() {
    uni.navigateTo({ url: "/pages/spend-create/index" });
}

watch(selectedCategory, load);
onMounted(load);

defineExpose({ refresh: load });
</script>

<style scoped>
.square {
    padding-bottom: 16rpx;
}

.square-intro {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding: 12rpx 0 20rpx;
    border-bottom: 2rpx solid #1a1a1a;
}

.square-kicker {
    display: block;
    color: #cc4b37;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 2rpx;
}

.square-title {
    display: block;
    margin-top: 6rpx;
    font-size: 34rpx;
    font-weight: 900;
}

.square-count {
    color: #817a72;
    font-size: 20rpx;
}

.category-scroll {
    width: 100%;
    margin: 22rpx 0 4rpx;
    white-space: nowrap;
}

.category-row {
    display: inline-flex;
    gap: 10rpx;
}

.category-chip {
    padding: 10rpx 20rpx;
    border: 1rpx solid #c7c1b9;
    background: #fff;
    color: #746e68;
    font-size: 20rpx;
    font-weight: 700;
}

.category-chip.active {
    border-color: #1a1a1a;
    background: #1a1a1a;
    color: #fffaf3;
}

.square-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12rpx;
    margin-top: 28rpx;
    padding: 56rpx 32rpx;
    border: 2rpx dashed #bdb6ad;
    background: #fff;
    color: #817a72;
    font-size: 22rpx;
    text-align: center;
}

.state-mark,
.empty-icon {
    color: #cc4b37;
    font-size: 54rpx;
    font-weight: 900;
    line-height: 1;
}

.empty-title {
    color: #1a1a1a;
    font-size: 29rpx;
    font-weight: 900;
}

.empty-copy {
    font-size: 21rpx;
}

.empty-action {
    margin-top: 10rpx;
    padding: 16rpx 26rpx;
    border: 2rpx solid #1a1a1a;
    background: #cc4b37;
    box-shadow: 3rpx 3rpx 0 #1a1a1a;
    color: #fff;
    font-size: 21rpx;
    font-weight: 900;
}

.retry-link {
    color: #cc4b37;
    font-weight: 800;
}

.square-list {
    display: flex;
    flex-direction: column;
    gap: 18rpx;
    margin-top: 22rpx;
}

.square-card {
    padding: 26rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.square-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}

.card-head,
.anon,
.card-main,
.card-foot {
    display: flex;
    align-items: center;
}

.card-head,
.card-main,
.card-foot {
    justify-content: space-between;
}

.anon {
    min-width: 0;
    gap: 14rpx;
}

.anon-avatar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 62rpx;
    height: 62rpx;
    border: 2rpx solid #1a1a1a;
    color: #1a1a1a;
    font-size: 21rpx;
    font-weight: 950;
    letter-spacing: 1rpx;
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

.anon-copy {
    min-width: 0;
}

.anon-name {
    display: block;
    font-size: 21rpx;
    font-weight: 900;
}

.anon-meta {
    display: block;
    margin-top: 4rpx;
    color: #908981;
    font-size: 18rpx;
}

.card-status {
    flex-shrink: 0;
    margin-left: 16rpx;
    padding: 5rpx 10rpx;
    border: 1rpx solid currentColor;
    font-size: 17rpx;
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

.card-main {
    align-items: baseline;
    margin-top: 22rpx;
}

.card-image {
    position: relative;
    width: 100%;
    height: 280rpx;
    margin-top: 18rpx;
    overflow: hidden;
    border: 1rpx solid #c8c1b8;
    background: #f2eee9;
}

.card-image image {
    width: 100%;
    height: 100%;
}

.image-more {
    position: absolute;
    right: 12rpx;
    bottom: 12rpx;
    min-width: 58rpx;
    padding: 6rpx 10rpx;
    background: rgba(26, 26, 26, 0.82);
    color: #fff;
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    text-align: center;
}

.product-name {
    flex: 1;
    min-width: 0;
    font-size: 32rpx;
    font-weight: 950;
}

.product-price {
    margin-left: 18rpx;
    font-size: 25rpx;
    font-weight: 900;
}

.product-price.no-cost {
    color: #908981;
    font-size: 18rpx;
    font-weight: 700;
}

.reason-copy {
    display: -webkit-box;
    margin-top: 10rpx;
    overflow: hidden;
    color: #5e5953;
    font-size: 22rpx;
    line-height: 1.55;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
}

.reason-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8rpx;
    margin-top: 14rpx;
}

.reason-tag {
    padding: 5rpx 10rpx;
    background: #f2eee9;
    color: #746e68;
    font-size: 17rpx;
}

.self-vote {
    display: inline-flex;
    margin-top: 16rpx;
    padding: 6rpx 12rpx;
    border: 1rpx solid #b9b1a7;
    color: #817a72;
    font-size: 17rpx;
    font-weight: 800;
}

.self-vote.approved {
    border-color: #247a56;
    background: #eaf5ef;
    color: #247a56;
}

.self-vote.rejected {
    border-color: #a33325;
    background: #fff1ed;
    color: #a33325;
}

.card-foot {
    margin-top: 20rpx;
    padding-top: 15rpx;
    border-top: 1rpx dashed #c8c1b8;
    color: #817a72;
    font-size: 18rpx;
}

.vote-count-row {
    display: flex;
    gap: 8rpx;
}

.vote-count-pill {
    display: flex;
    align-items: center;
    gap: 6rpx;
    min-width: 0;
    padding: 6rpx 9rpx;
    border: 1rpx solid transparent;
}

.vote-count-pill.yes {
    border-color: #b9dfc9;
    background: #eaf7ef;
    color: #247a56;
}

.vote-count-pill.no {
    border-color: #efc2b8;
    background: #fff0ec;
    color: #a33325;
}

.vote-count-emoji {
    font-size: 19rpx;
    line-height: 1;
}

.vote-count-label {
    font-size: 17rpx;
    font-weight: 800;
}

.vote-count-number {
    min-width: 30rpx;
    padding: 2rpx 7rpx;
    border-radius: 999rpx;
    color: #fff;
    font-size: 18rpx;
    font-weight: 950;
    line-height: 1.25;
    text-align: center;
}

.vote-count-pill.yes .vote-count-number {
    background: #247a56;
}

.vote-count-pill.no .vote-count-number {
    background: #a33325;
}

.card-arrow {
    color: #1a1a1a;
    font-size: 26rpx;
}
</style>
