<template>
    <view class="gallery-page">
        <image
            class="gallery-bg"
            :src="galleryBg"
            mode="aspectFill"
        />
        <TopNavBar title="我的展柜" @back="goBack" variant="cream" />
        <view class="gallery-header">
            <text class="eyebrow">NEI HAO · COLLECTION</text>
            <text class="count">{{ headerCount }}</text>
        </view>

        <template v-if="cards.length">
            <view class="mode-switch">
                <view class="mode-switch__track">
                    <text
                        class="mode-switch__item"
                        :class="{ 'is-active': viewMode === 'wall' }"
                        @click="switchMode('wall')"
                    >图鉴墙</text>
                    <text
                        class="mode-switch__item"
                        :class="{ 'is-active': viewMode === 'stage' }"
                        @click="switchMode('stage')"
                    >展台</text>
                </view>
            </view>

            <view v-if="viewMode === 'wall'" class="wall">
                <view class="wall-grid">
                    <view
                        v-for="card in cards"
                        :key="card.id"
                        class="wall-slot"
                        @click="openPreview(card)"
                    >
                        <view class="wall-card-scale">
                            <MoodCardView
                                :card="card"
                                side="front"
                                :width="600"
                            />
                        </view>
                    </view>
                    <view
                        v-for="n in emptySlotCount"
                        :key="`empty-${n}`"
                        class="wall-slot wall-slot--empty"
                    >
                        <text class="wall-slot__hint">待收集</text>
                    </view>
                </view>
            </view>

            <template v-else>
                <view class="filter-row">
                    <view
                        v-for="option in filterOptions"
                        :key="option.value"
                        class="filter-chip"
                        :class="{
                            'filter-chip--active':
                                filterKind === option.value,
                        }"
                        @click="setFilter(option.value)"
                    >
                        <text class="filter-chip__label">{{
                            option.label
                        }}</text>
                        <text class="filter-chip__count">{{
                            option.count
                        }}</text>
                    </view>
                </view>

                <view
                    v-if="stageCards.length"
                    class="gallery-stage"
                    @touchstart="onTouchStart"
                    @touchend="onTouchEnd"
                >
                    <view class="coverflow">
                        <view
                            v-for="(card, index) in stageCards"
                            :key="card.id"
                            class="cover-card"
                            :class="coverClass(index)"
                            @click="handleCardClick(index)"
                        >
                            <MoodCardView
                                :card="card"
                                side="front"
                                :width="500"
                            />
                            <view class="card-ground-shadow" />
                        </view>
                    </view>
                    <view class="stage-nav">
                        <text class="nav-arrow" @click.stop="prevCard"
                            >‹</text
                        >
                        <text class="nav-counter">
                            {{ activeIndex + 1 }} / {{ stageCards.length }}
                        </text>
                        <text class="nav-arrow" @click.stop="nextCard"
                            >›</text
                        >
                    </view>
                </view>

                <view v-else class="stage-empty">
                    <text class="stage-empty__title"
                        >这种卡还没有收藏</text
                    >
                    <text class="stage-empty__copy"
                        >换个筛选看看，或者先回首页抽一张。</text
                    >
                </view>
            </template>
        </template>

        <view v-else class="empty-state">
            <view class="empty-card">
                <MoodCardView :card="null" side="back" :width="420" />
            </view>
            <text class="empty-title">展柜还是空的</text>
            <text class="empty-copy">先抽一张今天的心情卡，再回来看看。</text>
            <button class="empty-button" @click="goDraw">去抽卡</button>
        </view>

        <view class="gallery-footer">
            <text class="footer-hint">{{ footerHint }}</text>
            <text v-if="cards.length" class="reset-link" @click="resetDemo">
                重新演示
            </text>
        </view>

        <view v-if="previewCard" class="preview" @click="closePreview">
            <image
                class="preview-bg"
                :src="MOOD_GALLERY_STAGE_BG"
                mode="aspectFill"
            />
            <view class="preview-card" @click.stop="togglePreviewSide">
                <MoodCardView
                    :card="previewCard"
                    :side="previewSide"
                    :width="620"
                    @flip="onPreviewFlip"
                    @update-card="onPreviewUpdate"
                />
            </view>
            <view class="preview-actions">
                <text
                    class="preview-save"
                    @click.stop="savePreviewShare"
                >
                    {{ savingPreview ? "正在生成…" : "保存分享图" }}
                </text>
            </view>
            <text class="preview-hint"
                >点宠物逗它 · 点卡片翻面 · 长按翻面 · 点空白关闭</text
            >
            <MoodCardPoster ref="posterRef" :card="previewCard" />
        </view>

        <!-- 新手漫游引导（一次性；空展柜不弹不写） -->
        <GuideTour
            v-model:visible="galleryGuideVisible"
            :steps="galleryGuideSteps"
            storage-key="neihao_guide_gallery_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="galleryGuideVisible = false"
            @skip="galleryGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, getCurrentInstance } from "vue";
import { onShareAppMessage, onShow } from "@dcloudio/uni-app";
import MoodCardView from "@/components/mood-card.vue";
import MoodCardPoster from "@/components/mood-card-poster.vue";
import TopNavBar from "@/components/top-nav-bar.vue";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";
import type {
    MoodCard,
    MoodCardKind,
} from "@/data/mood-cards";
import {
    MOOD_GALLERY_STAGE_BG,
    MOOD_GALLERY_WALL_BG,
} from "@/data/mood-cards";
import {
    loadMoodCards,
    patchStoredMoodCard,
    resetMoodCards,
} from "@/composables/use-mood-cards";

type GalleryFilter = "all" | MoodCardKind;

const cards = ref<MoodCard[]>([]);

// ===== 新手漫游引导（一次性；空展柜不弹不写） =====
const GALLERY_GUIDE_KEY = "neihao_guide_gallery_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const galleryGuideVisible = ref(false);
const galleryGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".mode-switch",
        text: "展柜有两种摆法：「图鉴墙」一墙看全，「展台」一张张翻。",
    },
    {
        target: ".wall-slot",
        text: "点卡片就能放大预览、保存分享图；底部「重新演示」会清空展柜，慎点。",
    },
]);

function maybeShowGalleryGuide() {
    if (!cards.value.length) return;
    if (hasSeenGuide(GALLERY_GUIDE_KEY)) return;
    if (galleryGuideVisible.value) return;
    galleryGuideVisible.value = true;
}

const viewMode = ref<"wall" | "stage">("wall");
const filterKind = ref<GalleryFilter>("all");
const activeIndex = ref(0);
const previewCard = ref<MoodCard | null>(null);
const previewSide = ref<"front" | "back">("front");
const savingPreview = ref(false);
const posterRef = ref<any>(null);

const emptySlotCount = 3;

const stageCards = computed<MoodCard[]>(() =>
    filterKind.value === "all"
        ? cards.value
        : cards.value.filter((card) => card.kind === filterKind.value),
);

const galleryBg = computed(() =>
    viewMode.value === "stage"
        ? MOOD_GALLERY_STAGE_BG
        : MOOD_GALLERY_WALL_BG,
);

const kindCounts = computed(() => ({
    normal: cards.value.filter((card) => card.kind === "normal").length,
    egg: cards.value.filter((card) => card.kind === "egg").length,
    duo: cards.value.filter((card) => card.kind === "duo").length,
}));

const filterOptions = computed<
    Array<{ value: GalleryFilter; label: string; count: number }>
>(() => [
    { value: "all", label: "全部", count: cards.value.length },
    { value: "normal", label: "普通", count: kindCounts.value.normal },
    { value: "egg", label: "彩蛋", count: kindCounts.value.egg },
    { value: "duo", label: "DUO", count: kindCounts.value.duo },
]);

const headerCount = computed(() => {
    if (!cards.value.length) return "还没有收藏";
    if (viewMode.value === "stage") {
        return `已收藏 ${cards.value.length} 张`;
    }
    return `已收藏 ${cards.value.length} 张 · 普通 ${kindCounts.value.normal} / 彩蛋 ${kindCounts.value.egg} / DUO ${kindCounts.value.duo}`;
});

const footerHint = computed(() => {
    if (!cards.value.length) return "左右滑动 · 点卡片查看 · 点宠物逗它";
    return viewMode.value === "wall"
        ? "点卡片查看 · 点宠物逗它 · 虚线槽待收集"
        : "左右滑动 · 点卡片查看 · 点宠物逗它";
});

let positioned = false;
let touchStartX = 0;
let touchStartY = 0;
let swipeTriggered = false;
let lastFlipAt = 0;

function clampActiveIndex() {
    const max = stageCards.value.length - 1;
    if (activeIndex.value > max) activeIndex.value = max < 0 ? 0 : max;
    if (activeIndex.value < 0) activeIndex.value = 0;
}

function switchMode(mode: "wall" | "stage") {
    viewMode.value = mode;
}

function setFilter(value: GalleryFilter) {
    filterKind.value = value;
}

watch(filterKind, () => {
    activeIndex.value = 0;
    clampActiveIndex();
});

watch(
    () => stageCards.value.length,
    () => clampActiveIndex(),
);

function refresh() {
    const next = loadMoodCards();
    cards.value = next;

    if (!positioned) {
        activeIndex.value = stageCards.value.length
            ? stageCards.value.length - 1
            : 0;
        positioned = true;
    } else {
        clampActiveIndex();
    }

    if (
        previewCard.value &&
        !next.some((card) => card.id === previewCard.value?.id)
    ) {
        previewCard.value = null;
    }
}

function coverClass(index: number) {
    const diff = index - activeIndex.value;
    if (diff === 0) return "is-active";
    if (diff === -1) return "is-prev";
    if (diff === 1) return "is-next";
    return diff < 0 ? "is-far-prev" : "is-far-next";
}

function selectCard(index: number) {
    if (index < 0 || index >= stageCards.value.length) return;
    activeIndex.value = index;
}

function prevCard() {
    const next = activeIndex.value - 1;
    selectCard(next < 0 ? stageCards.value.length - 1 : next);
}

function nextCard() {
    const next = activeIndex.value + 1;
    selectCard(next >= stageCards.value.length ? 0 : next);
}

function onTouchStart(event: TouchEvent) {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
}

function onTouchEnd(event: TouchEvent) {
    const touch = event.changedTouches[0];
    if (!touch) return;
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;
    if (Math.abs(deltaX) < 42 || Math.abs(deltaX) <= Math.abs(deltaY)) {
        return;
    }
    swipeTriggered = true;
    setTimeout(() => {
        swipeTriggered = false;
    }, 320);
    if (deltaX > 0) prevCard();
    else nextCard();
}

function handleCardClick(index: number) {
    if (swipeTriggered) return;
    if (index === activeIndex.value) {
        openPreview(stageCards.value[index]);
        return;
    }
    selectCard(index);
}

function openPreview(card: MoodCard) {
    if (!card) return;
    previewCard.value = card;
    previewSide.value = "front";
}

function closePreview() {
    previewCard.value = null;
}

function togglePreviewSide() {
    if (Date.now() - lastFlipAt < 450) return;
    previewSide.value =
        previewSide.value === "front" ? "back" : "front";
}

function onPreviewFlip() {
    lastFlipAt = Date.now();
    previewSide.value =
        previewSide.value === "front" ? "back" : "front";
}

function onPreviewUpdate(patch: { note?: string; stampedAt?: number }) {
    if (!previewCard.value) return;
    const updated = patchStoredMoodCard(previewCard.value.id, patch);
    cards.value = updated;
    const current = updated.find(
        (card) => card.id === previewCard.value?.id,
    );
    if (current) previewCard.value = current;
}

async function savePreviewShare() {
    if (savingPreview.value || !previewCard.value) return;
    savingPreview.value = true;
    try {
        await posterRef.value?.save?.();
    } finally {
        savingPreview.value = false;
    }
}

function goDraw() {
    uni.switchTab({ url: "/pages/mood-card/index" });
}

function goBack() {
    uni.navigateBack();
}

function resetDemo() {
    uni.showModal({
        title: "重新演示",
        content: "会清空本地已收藏的心情卡，重新走一遍教程流程。",
        confirmText: "重新开始",
        confirmColor: "#FF6659",
        success: (result) => {
            if (!result.confirm) return;
            resetMoodCards();
            previewCard.value = null;
            uni.switchTab({ url: "/pages/mood-card/index" });
        },
    });
}

onShow(() => {
    refresh();
    nextTick(() => maybeShowGalleryGuide());
});

onMounted(() => {
    nextTick(() => maybeShowGalleryGuide());
});

onShareAppMessage(() => ({
    title: "来看看我的心情卡展柜",
    path: "/pages/mood-card/index",
}));
</script>

<style scoped>
.gallery-page {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: calc(
        100vh - var(--window-bottom, 0px)
    );
    padding: 0 0 42rpx;
    box-sizing: border-box;
    overflow: hidden;
    background-color: #fff6ea;
    color: #24201F;
}

/* 展柜底图：图鉴墙 / 展台两张 9:16 手绘底图铺满整页 */
.gallery-bg {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    pointer-events: none;
}

.gallery-header {
    position: relative;
    z-index: 1;
    padding: 20rpx 44rpx 18rpx;
    border-bottom: 3rpx solid #24201F;
    margin-bottom: 20rpx;
}

.eyebrow {
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 20rpx;
    letter-spacing: 2rpx;
    color: #6F645C;
}

.count {
    display: block;
    margin-top: 10rpx;
    font-size: 22rpx;
    color: #6F645C;
}

.gallery-stage {
    position: relative;
    z-index: 1;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    perspective: 1800rpx;
}

.coverflow {
    position: relative;
    width: 100%;
    height: 720rpx;
    transform-style: preserve-3d;
}

.cover-card {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 500rpx;
    height: 667rpx;
    margin-top: -333rpx;
    margin-left: -250rpx;
    opacity: 0;
    transform: translateX(0) scale(0.62) rotateY(0deg);
    transform-origin: center center;
    transition:
        transform 0.5s cubic-bezier(0.22, 0.8, 0.24, 1),
        opacity 0.5s ease;
    pointer-events: none;
}

.cover-card.is-prev {
    z-index: 2;
    opacity: 0.58;
    transform: translateX(-270rpx) scale(0.8) rotateY(16deg);
    pointer-events: auto;
}

.cover-card.is-next {
    z-index: 2;
    opacity: 0.58;
    transform: translateX(270rpx) scale(0.8) rotateY(-16deg);
    pointer-events: auto;
}

.cover-card.is-active {
    z-index: 4;
    opacity: 1;
    transform: translateX(0) scale(1) rotateY(0deg);
    pointer-events: auto;
}

.cover-card.is-far-prev {
    z-index: 1;
    opacity: 0;
    transform: translateX(-500rpx) scale(0.64) rotateY(20deg);
}

.cover-card.is-far-next {
    z-index: 1;
    opacity: 0;
    transform: translateX(500rpx) scale(0.64) rotateY(-20deg);
}

.card-ground-shadow {
    position: absolute;
    bottom: 4rpx;
    left: 50%;
    width: 380rpx;
    height: 54rpx;
    transform: translateX(-50%);
    border-radius: 50%;
    background: radial-gradient(ellipse, rgba(88, 64, 54, 0.2) 0%, rgba(88, 64, 54, 0) 70%);
    pointer-events: none;
}

.stage-nav {
    position: absolute;
    bottom: 0;
    left: 50%;
    display: flex;
    align-items: center;
    gap: 24rpx;
    transform: translateX(-50%);
}

.nav-arrow {
    padding: 10rpx 26rpx;
    font-size: 44rpx;
    line-height: 1;
    color: #24201F;
    border: 2rpx solid #24201F;
    background: #FFFDF8;
    box-shadow: 2rpx 2rpx 0 #24201F;
}
.nav-arrow:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 0 0 0 #24201F;
}

.nav-counter {
    min-width: 74rpx;
    font-size: 21rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #6F645C;
    text-align: center;
}

.empty-state {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0 60rpx;
}

.empty-card {
    opacity: 0.5;
    transform: rotateY(-8deg) rotateX(3deg) scale(0.86);
}

.empty-title {
    margin-top: 44rpx;
    font-size: 38rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #24201F;
}

.empty-copy {
    margin-top: 14rpx;
    font-size: 24rpx;
    line-height: 1.7;
    color: #6F645C;
    text-align: center;
}

.empty-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 340rpx;
    height: 88rpx;
    margin-top: 36rpx;
    padding: 0;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFD34E;
    color: #24201F;
    font-size: 27rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
}

.empty-button:active {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}

.empty-button::after {
    border: none;
}

.gallery-footer {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 44rpx;
}

.footer-hint {
    font-size: 21rpx;
    letter-spacing: 1rpx;
    color: #6F645C;
}

.reset-link {
    font-size: 21rpx;
    color: #FF6659;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 6rpx;
}

.preview {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 40;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: #fff6ea;
}

.preview-bg {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    pointer-events: none;
}

.preview-card {
    position: relative;
    z-index: 1;
    transform: scale(0.96);
    transition: transform 0.3s ease;
}

.preview-actions {
    position: relative;
    z-index: 1;
    margin-top: 30rpx;
}

.preview-save {
    display: inline-block;
    padding: 16rpx 38rpx;
    border: 2rpx solid #24201F;
    border-radius: 0;
    background: #FFFDF8;
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #24201F;
    box-shadow: 4rpx 4rpx 0 #24201F;
}
.preview-save:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}

.preview-hint {
    position: relative;
    z-index: 1;
    margin-top: 26rpx;
    font-size: 22rpx;
    color: #6F645C;
}

.mode-switch {
    position: relative;
    z-index: 2;
    display: flex;
    justify-content: center;
    padding: 0 44rpx 18rpx;
}

.mode-switch__track {
    display: flex;
    border: 2rpx solid #24201F;
    border-radius: 0;
    background: #FFFDF8;
    box-shadow: 2rpx 2rpx 0 #24201F;
}

.mode-switch__item {
    padding: 12rpx 34rpx;
    border-radius: 0;
    font-size: 25rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #6F645C;
    transition: background 0.25s ease, color 0.25s ease;
}

.mode-switch__item.is-active {
    background: #24201F;
    color: #fff6ea;
}

.filter-row {
    position: relative;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    gap: 14rpx;
    justify-content: center;
    padding: 0 44rpx 16rpx;
}

.filter-chip {
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 10rpx 22rpx;
    border: 2rpx solid #24201F;
    border-radius: 0;
    background: #FFFDF8;
    box-shadow: 2rpx 2rpx 0 #24201F;
}

.filter-chip--active {
    border-color: #FF6659;
    background: rgba(255, 102, 89, 0.1);
    box-shadow: 2rpx 2rpx 0 #FF6659;
}

.filter-chip__label {
    font-size: 24rpx;
    letter-spacing: 1rpx;
    color: #24201F;
}

.filter-chip__count {
    font-size: 20rpx;
    color: #8B7F74;
}

.filter-chip--active .filter-chip__label,
.filter-chip--active .filter-chip__count {
    color: #FF6659;
}

.wall {
    position: relative;
    z-index: 1;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
}

.wall-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 18rpx;
    padding: 10rpx 40rpx 30rpx;
}

.wall-slot {
    position: relative;
    width: 210rpx;
    height: 280rpx;
    flex-shrink: 0;
    /* 圆章/投影略超出 210×280，留给 grid gap，不裁切 */
    overflow: visible;
}

/* 图鉴墙小卡：600×800 设计尺寸整体等比缩到 210×280（scale 0.35），
   避免固定 rpx 圆角/字号在 210rpx 宽度下溢出裁切 */
.wall-card-scale {
    position: absolute;
    top: 0;
    left: 0;
    width: 600rpx;
    height: 800rpx;
    transform: scale(0.35);
    transform-origin: top left;
}

.wall-slot--empty {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 2rpx dashed rgba(36, 32, 31, 0.35);
    border-radius: 0;
    background: rgba(255, 253, 248, 0.45);
}

.wall-slot__hint {
    font-size: 22rpx;
    letter-spacing: 2rpx;
    color: #8B7F74;
}

.stage-empty {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0 60rpx;
}

.stage-empty__title {
    font-size: 34rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #24201F;
}

.stage-empty__copy {
    margin-top: 14rpx;
    font-size: 24rpx;
    line-height: 1.7;
    color: #6F645C;
    text-align: center;
}
</style>
