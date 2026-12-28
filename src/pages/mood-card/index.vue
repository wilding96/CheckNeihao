<template>
    <view class="draw-page">
        <!-- 背景装饰：暖奶油 → 暖黄渐变 + 星星 / 云朵 / 方块 -->
        <view class="draw-bg" aria-hidden="true">
            <view class="bg-glow" />
            <view class="bg-cloud bg-cloud--left" />
            <view class="bg-cloud bg-cloud--right" />
            <view class="bg-block bg-block--left" />
            <view class="bg-block bg-block--right" />
            <view class="bg-star bg-star--a bg-star--outline" />
            <view class="bg-star bg-star--b" />
            <view class="bg-star bg-star--c bg-star--outline" />
            <view class="bg-star bg-star--d" />
            <view class="bg-star bg-star--e" />
            <view class="bg-star bg-star--f" />
        </view>

        <TopNavBar
            variant="cream"
            title="内耗实验室"
            @back="goHome"
        >
            <template #right>
                <view
                    class="gallery-entry"
                    hover-class="gallery-entry--pressed"
                    :hover-stay-time="60"
                    @click="goGallery"
                >
                    <text class="gallery-entry__text">{{
                        galleryEntryLabel
                    }}</text>
                </view>
            </template>
        </TopNavBar>

        <view class="draw-body">
            <!-- ============ 屏 1：抽卡前卡堆 ============ -->
            <view
                v-if="phase === 'idle'"
                class="idle-stage"
                @click="draw"
            >
                <view class="idle-stack">
                    <view class="stack-back stack-back--left" />
                    <view class="stack-back stack-back--right" />
                    <view class="stack-front">
                        <view class="stack-front__paper" />
                        <view class="stack-front__frame" />
                        <text class="stack-title">今日处方</text>
                        <text class="stack-sub">今天也要元气满满！</text>
                        <text class="stack-sub">记得给自己一点鼓励～</text>
                        <image
                            class="stack-cat"
                            :src="MOOD_CARD_ART.catIdle"
                            mode="aspectFit"
                        />
                    </view>
                    <view class="stack-pill-row">
                        <view class="stack-pill">
                            <text class="stack-pill__dot">·</text>
                            <text>心情卡</text>
                            <text class="stack-pill__dot">·</text>
                        </view>
                    </view>
                </view>

                <view class="idle-actions">
                    <button class="primary-draw" @click.stop="draw">
                        <view class="primary-draw__star" />
                        <text class="primary-draw__text">{{
                            drawButtonLabel
                        }}</text>
                    </button>
                    <text class="draw-caption"
                        >点击抽卡，收获今日专属心情</text
                    >
                </view>
            </view>

            <!-- ============ 屏 2 / 屏 3 + 翻牌中 ============ -->
            <template v-else>
                <view class="card-area">
                    <view
                        class="card-stage"
                        :class="{
                            'card-stage--drawing': phase === 'drawing',
                        }"
                        @click="onCardStageTap"
                        @touchstart="onTouchStart"
                        @touchmove="onTouchMove"
                        @touchend="onTouchEnd"
                        @touchcancel="onTouchEnd"
                    >
                        <view
                            class="card-tilt"
                            :style="tiltActive ? tiltStyle : undefined"
                        >
                            <MoodCardView
                                :card="activeCard"
                                :side="side"
                                :width="600"
                                @flip="onFlip"
                                @update-card="onCardUpdate"
                            />
                        </view>
                    </view>
                </view>

                <view class="actions">
                    <button
                        v-if="phase === 'drawing'"
                        class="primary-draw primary-draw--disabled"
                        disabled
                    >
                        <view
                            class="primary-draw__star primary-draw__star--dim"
                        />
                        <text class="primary-draw__text">翻牌中...</text>
                    </button>

                    <!-- 揭晓 / 已收下：正面背面都显示黄色主按钮，翻面与保存放下面 -->
                    <template v-else>
                        <button
                            v-if="phase === 'revealed'"
                            class="primary-yellow"
                            @click="collect"
                        >
                            <text class="primary-yellow__text">{{
                                collectButtonLabel
                            }}</text>
                        </button>
                        <button
                            v-else
                            class="primary-yellow"
                            @click="goGallery"
                        >
                            <text class="primary-yellow__text"
                                >去展柜看看</text
                            >
                        </button>
                        <view class="pill-row">
                            <text class="pill pill--white" @click="toggleSide"
                                >{{
                                    side === "front"
                                        ? "再看卡片背面"
                                        : "看看卡片正面"
                                }}</text
                            >
                            <text
                                v-if="activeCard"
                                class="pill pill--white"
                                @click="saveShareImage"
                                >{{
                                    savingPoster ? "正在生成…" : "保存分享图"
                                }}</text
                            >
                        </view>
                        <text v-if="hintVisible" class="hint">{{ hint }}</text>
                    </template>
                </view>
            </template>

            <MoodCardPoster ref="posterRef" :card="activeCard" />
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { onHide, onShareAppMessage, onShow } from "@dcloudio/uni-app";
import TopNavBar from "@/components/top-nav-bar.vue";
import MoodCardView from "@/components/mood-card.vue";
import MoodCardPoster from "@/components/mood-card-poster.vue";
import {
    MOOD_CARD_ART,
    resolveMoodCardKind,
    type MoodCard,
    type MoodCardKind,
    type MoodCardSource,
} from "@/data/mood-cards";
import {
    createMoodCard,
    getTodayDailyCard,
    getTutorialStage,
    loadMoodCards,
    patchStoredMoodCard,
    saveMoodCards,
} from "@/composables/use-mood-cards";
import { useCardTilt } from "@/composables/use-card-tilt";

type DrawPhase = "idle" | "drawing" | "revealed" | "finished";

const cards = ref<MoodCard[]>([]);
const activeCard = ref<MoodCard | null>(null);
const phase = ref<DrawPhase>("idle");
const side = ref<"front" | "back">("back");
const savingPoster = ref(false);
const posterRef = ref<any>(null);
const {
    tiltStyle,
    start: startTilt,
    stop: stopTilt,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
} = useCardTilt();
let lastFlipAt = 0;

const tutorialStage = computed(() => getTutorialStage(cards.value));
const tutorialDone = computed(() => tutorialStage.value === "done");
const todayCard = computed(() => getTodayDailyCard(cards.value));

const tiltActive = computed(
    () => phase.value === "revealed" || phase.value === "finished",
);

const hintVisible = computed(
    () =>
        side.value === "front" &&
        (phase.value === "revealed" || phase.value === "finished"),
);

const drawButtonLabel = computed(() => {
    if (!tutorialDone.value) {
        return tutorialStage.value === "normal"
            ? "抽第一张心情卡"
            : "抽第二张心情卡";
    }
    return "抽一张今日心情卡";
});

const collectButtonLabel = computed(() => {
    if (activeCard.value?.kind === "duo") return "收下双宠彩蛋卡";
    return activeCard.value?.kind === "egg" ? "收下彩蛋卡" : "收下这张卡";
});

const galleryEntryLabel = computed(() =>
    cards.value.length > 0 ? `展柜 ${cards.value.length}` : "展柜",
);

const hint = computed(() => {
    if (phase.value === "drawing") return "别急，卡正在翻面";
    if (phase.value === "revealed") {
        return activeCard.value?.kind === "duo"
            ? "两只小家伙都来了，点它们逗逗，点卡片翻面"
            : "点小动物逗逗它，点卡片翻面";
    }
    if (phase.value === "finished") {
        if (activeCard.value?.source === "tutorial") {
            return "两张教程卡已经放进你的展柜";
        }
        return "每天只能抽一次 · 点宠物逗逗它";
    }
    return "点小动物逗逗它，点卡片翻面";
});

let timers: ReturnType<typeof setTimeout>[] = [];

function clearTimers() {
    timers.forEach((timer) => clearTimeout(timer));
    timers = [];
}

function syncFromStorage() {
    cards.value = loadMoodCards();
    if (phase.value === "drawing") return;

    const stage = getTutorialStage(cards.value);
    const today = getTodayDailyCard(cards.value);

    if (stage !== "done") {
        activeCard.value = null;
        side.value = "back";
        phase.value = "idle";
        return;
    }

    if (today) {
        activeCard.value = today;
        side.value = "front";
        phase.value = "finished";
        return;
    }

    activeCard.value = null;
    side.value = "back";
    phase.value = "idle";
}

function draw() {
    if (phase.value === "drawing") return;
    if (tutorialDone.value && todayCard.value) return;
    if (phase.value !== "idle") return;

    let kind: MoodCardKind;
    let source: MoodCardSource;
    if (!tutorialDone.value) {
        kind = tutorialStage.value === "normal" ? "normal" : "egg";
        source = "tutorial";
    } else {
        kind = resolveMoodCardKind(cards.value.length + 1, new Date());
        source = "daily";
    }

    const card = createMoodCard(
        kind,
        source,
        new Date(),
        cards.value.length + 1,
    );
    cards.value = [...cards.value, card];
    saveMoodCards(cards.value);

    clearTimers();
    activeCard.value = card;
    side.value = "back";
    phase.value = "drawing";

    timers.push(
        setTimeout(() => {
            side.value = "front";
        }, 720),
    );
    timers.push(
        setTimeout(() => {
            phase.value = "revealed";
        }, 1420),
    );
}

function collect() {
    if (phase.value !== "revealed" || !activeCard.value) return;
    if (activeCard.value.source === "tutorial") {
        if (activeCard.value.kind === "egg") {
            uni.showToast({ title: "教程完成", icon: "none" });
        }
        activeCard.value = null;
        side.value = "back";
        phase.value = "idle";
        return;
    }
    phase.value = "finished";
}

function toggleSide() {
    if (phase.value !== "revealed" && phase.value !== "finished") return;
    side.value = side.value === "front" ? "back" : "front";
}

function onFlip() {
    if (phase.value !== "revealed" && phase.value !== "finished") return;
    lastFlipAt = Date.now();
    toggleSide();
}

function onCardStageTap() {
    if (phase.value === "idle") {
        draw();
        return;
    }
    if (phase.value === "drawing") return;
    if (Date.now() - lastFlipAt < 450) return;
    toggleSide();
}

function onCardUpdate(patch: { note?: string; stampedAt?: number }) {
    if (!activeCard.value) return;
    const updated = patchStoredMoodCard(activeCard.value.id, patch);
    cards.value = updated;
    const current = updated.find(
        (card) => card.id === activeCard.value?.id,
    );
    if (current) activeCard.value = current;
}

async function saveShareImage() {
    if (savingPoster.value || !activeCard.value) return;
    savingPoster.value = true;
    try {
        await posterRef.value?.save?.();
    } finally {
        savingPoster.value = false;
    }
}

function goGallery() {
    uni.navigateTo({ url: "/pages/mood-card/gallery" });
}

function goHome() {
    uni.reLaunch({ url: "/pages/home/index" });
}

onShow(() => {
    syncFromStorage();
    startTilt();
});
onHide(stopTilt);
onBeforeUnmount(() => {
    stopTilt();
    clearTimers();
});

onShareAppMessage(() => ({
    title: "来内耗实验室，抽一张今天的心情卡",
    path: "/pages/mood-card/index",
}));
</script>

<style scoped>
.draw-page {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: calc(100vh - var(--window-bottom, 0px));
    box-sizing: border-box;
    overflow: hidden;
    background: linear-gradient(
        180deg,
        #fff9f0 0%,
        #fff4dc 46%,
        #ffe9b9 100%
    );
    color: #33251b;
}

/* ===== 背景装饰 ===== */
.draw-bg {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
}

.bg-glow {
    position: absolute;
    top: -120rpx;
    left: 50%;
    width: 760rpx;
    height: 560rpx;
    border-radius: 50%;
    background: radial-gradient(
        circle,
        rgba(255, 252, 240, 0.95) 0%,
        rgba(255, 246, 220, 0.4) 52%,
        rgba(255, 246, 220, 0) 74%
    );
    transform: translateX(-50%);
}

.bg-cloud {
    position: absolute;
    border-radius: 50%;
}

.bg-cloud--left {
    bottom: -160rpx;
    left: -200rpx;
    width: 620rpx;
    height: 520rpx;
    background: radial-gradient(
        circle,
        rgba(255, 222, 138, 0.55) 0%,
        rgba(255, 226, 150, 0.28) 48%,
        rgba(255, 226, 150, 0) 72%
    );
}

.bg-cloud--right {
    right: -220rpx;
    bottom: -120rpx;
    width: 640rpx;
    height: 560rpx;
    background: radial-gradient(
        circle,
        rgba(255, 214, 120, 0.42) 0%,
        rgba(255, 220, 140, 0.2) 50%,
        rgba(255, 220, 140, 0) 74%
    );
}

.bg-block {
    position: absolute;
    width: 170rpx;
    height: 170rpx;
    border-radius: 28rpx;
    background: rgba(255, 208, 98, 0.22);
}

.bg-block--left {
    bottom: 128rpx;
    left: -46rpx;
    transform: rotate(12deg);
}

.bg-block--right {
    right: -54rpx;
    bottom: 92rpx;
    width: 200rpx;
    height: 200rpx;
    background: rgba(255, 210, 104, 0.2);
    transform: rotate(-10deg);
}

.bg-star {
    position: absolute;
    width: 40rpx;
    height: 40rpx;
    background: #ffd34e;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        100% 50%,
        61% 65%,
        50% 100%,
        39% 65%,
        0% 50%,
        39% 35%
    );
    opacity: 0.9;
}

.bg-star--outline::after {
    content: "";
    position: absolute;
    top: 18%;
    right: 18%;
    bottom: 18%;
    left: 18%;
    background: #fff6e2;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        100% 50%,
        61% 65%,
        50% 100%,
        39% 65%,
        0% 50%,
        39% 35%
    );
}

.bg-star--a {
    top: 150rpx;
    left: 68rpx;
    width: 42rpx;
    height: 42rpx;
    transform: rotate(-8deg);
}

.bg-star--b {
    top: 430rpx;
    left: 46rpx;
    width: 34rpx;
    height: 34rpx;
    transform: rotate(10deg);
}

.bg-star--c {
    top: 476rpx;
    right: 50rpx;
    width: 40rpx;
    height: 40rpx;
    transform: rotate(6deg);
}

.bg-star--d {
    bottom: 150rpx;
    left: 40rpx;
    width: 28rpx;
    height: 28rpx;
    opacity: 0.75;
}

.bg-star--e {
    right: 42rpx;
    bottom: 300rpx;
    width: 26rpx;
    height: 26rpx;
    opacity: 0.8;
}

.bg-star--f {
    top: 190rpx;
    right: 86rpx;
    width: 22rpx;
    height: 22rpx;
    opacity: 0.6;
}

/* ===== 页面主体 ===== */
.draw-body {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24rpx;
    padding: 20rpx 40rpx 34rpx;
    box-sizing: border-box;
}

/* ===== 屏 1：卡堆 ===== */
.idle-stage {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.idle-stack {
    position: relative;
    width: 600rpx;
    height: 736rpx;
}

.stack-back {
    position: absolute;
    top: 18rpx;
    bottom: 18rpx;
    width: 580rpx;
    box-sizing: border-box;
    border: 4rpx solid #40322a;
    border-radius: 34rpx;
    background: linear-gradient(170deg, #fdf7ea 0%, #f8edd9 100%);
    box-shadow: 6rpx 8rpx 0 rgba(64, 50, 42, 0.22);
}

.stack-back--left {
    left: 16rpx;
    transform: rotate(-6deg);
    transform-origin: center bottom;
}

.stack-back--right {
    right: 16rpx;
    transform: rotate(5deg);
    transform-origin: center bottom;
}

.stack-front {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
    overflow: hidden;
    border: 4rpx solid #3b2c22;
    border-radius: 36rpx;
    background:
        radial-gradient(
            circle at 20% 8%,
            rgba(255, 252, 240, 0.9) 0%,
            rgba(255, 252, 240, 0) 46%
        ),
        linear-gradient(168deg, #fffbf1 0%, #fdf5e4 52%, #f9eeda 100%);
    box-shadow:
        10rpx 12rpx 0 rgba(59, 44, 34, 0.16),
        0 26rpx 46rpx rgba(140, 100, 50, 0.16);
}

.stack-front__paper {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background-image: repeating-linear-gradient(
        45deg,
        rgba(120, 96, 72, 0.05) 0,
        rgba(120, 96, 72, 0.05) 1.5rpx,
        rgba(120, 96, 72, 0) 1.5rpx,
        rgba(120, 96, 72, 0) 10rpx
    );
    pointer-events: none;
}

.stack-front__frame {
    position: absolute;
    top: 18rpx;
    right: 18rpx;
    bottom: 18rpx;
    left: 18rpx;
    z-index: 3;
    border: 2rpx solid rgba(178, 138, 88, 0.78);
    border-radius: 26rpx;
    pointer-events: none;
}

.stack-front__frame::after {
    content: "";
    position: absolute;
    top: 8rpx;
    right: 8rpx;
    bottom: 8rpx;
    left: 8rpx;
    border: 1rpx solid rgba(178, 138, 88, 0.34);
    border-radius: 20rpx;
}

.stack-pill-row {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    z-index: 6;
    display: flex;
    justify-content: center;
    transform: translateY(-50%);
}

.stack-pill {
    display: inline-flex;
    align-items: center;
    gap: 12rpx;
    padding: 12rpx 42rpx;
    box-sizing: border-box;
    border: 3rpx solid #3b2c22;
    border-radius: 999rpx;
    background: #fff9ec;
    font-size: 38rpx;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: 2rpx;
    color: #3b2c22;
    white-space: nowrap;
    box-shadow: 4rpx 5rpx 0 rgba(59, 44, 34, 0.18);
}

.stack-pill__dot {
    font-weight: 900;
    line-height: 1;
    opacity: 0.75;
}

.stack-title {
    position: relative;
    z-index: 4;
    margin-top: 104rpx;
    font-size: 104rpx;
    font-weight: 900;
    line-height: 1.08;
    letter-spacing: 8rpx;
    color: #33251b;
    white-space: nowrap;
}

.stack-sub {
    position: relative;
    z-index: 4;
    margin-top: 26rpx;
    font-size: 44rpx;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: 2rpx;
    color: #4a3a2d;
    white-space: nowrap;
}

.stack-sub + .stack-sub {
    margin-top: 16rpx;
}

.stack-cat {
    position: absolute;
    left: 50%;
    bottom: 14rpx;
    z-index: 2;
    width: 470rpx;
    height: 300rpx;
    transform: translateX(-50%);
    pointer-events: none;
}

.idle-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 32rpx;
    margin-top: 52rpx;
}

.primary-draw {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 18rpx;
    width: 560rpx;
    height: 136rpx;
    margin: 0 0 22rpx;
    padding: 0 24rpx;
    box-sizing: border-box;
    border: 7rpx solid #ffd34e;
    border-radius: 999rpx;
    background: #2b241e;
    color: #fffaf0;
    box-shadow:
        0 0 0 4rpx #2b241e,
        0 18rpx 0 4rpx #ffd34e,
        0 23rpx 0 4rpx #2b241e;
    transition: transform 0.12s ease;
}

.primary-draw::after {
    border: none;
}

.primary-draw:active {
    transform: translateY(8rpx);
    box-shadow:
        0 0 0 4rpx #2b241e,
        0 10rpx 0 4rpx #ffd34e,
        0 14rpx 0 4rpx #2b241e;
}

.primary-draw--disabled {
    opacity: 0.72;
}

.primary-draw__star {
    flex-shrink: 0;
    width: 44rpx;
    height: 44rpx;
    background: #ffd34e;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        100% 50%,
        61% 65%,
        50% 100%,
        39% 65%,
        0% 50%,
        39% 35%
    );
}

.primary-draw__star--dim {
    opacity: 0.55;
}

.primary-draw__text {
    font-size: 48rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: 2rpx;
    color: #fffaf0;
    white-space: nowrap;
}

.draw-caption {
    font-size: 32rpx;
    font-weight: 500;
    letter-spacing: 1rpx;
    color: #5d4a3a;
}

/* ===== 屏 2 / 屏 3 ===== */
.card-area {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.card-stage {
    position: relative;
    perspective: 1800rpx;
    transform-origin: center center;
}

.card-tilt {
    transform-style: preserve-3d;
    transition: transform 0.16s ease-out;
    will-change: transform;
}

.card-stage--drawing {
    animation: cardShake 0.42s ease-in-out infinite;
}

.hint {
    font-size: 30rpx;
    font-weight: 500;
    letter-spacing: 1rpx;
    color: #7a6552;
    text-align: center;
}

.actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 26rpx;
    width: 100%;
}

.primary-yellow {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 544rpx;
    height: 100rpx;
    margin: 0 8rpx 8rpx 0;
    padding: 0;
    box-sizing: border-box;
    border: 4rpx solid #24201f;
    border-radius: 999rpx;
    background: #ffd34e;
    color: #24201f;
    box-shadow: 6rpx 8rpx 0 #24201f;
    transition: transform 0.12s ease;
}

.primary-yellow::after {
    border: none;
}

.primary-yellow:active {
    transform: translate(3rpx, 4rpx);
    box-shadow: 2rpx 3rpx 0 #24201f;
}

.primary-yellow__text {
    font-size: 44rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: 3rpx;
    color: #24201f;
    white-space: nowrap;
}

.pill-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 28rpx;
}

.pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    white-space: nowrap;
}

.pill--white {
    width: 296rpx;
    height: 94rpx;
    border: 3rpx solid #24201f;
    border-radius: 30rpx;
    background: #fffdf8;
    color: #24201f;
    font-size: 34rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    box-shadow: 4rpx 5rpx 0 rgba(36, 32, 31, 0.82);
    transition: transform 0.12s ease;
}

.pill--white:active {
    transform: translate(2rpx, 3rpx);
    box-shadow: 1rpx 1rpx 0 #24201f;
}

/* ===== 顶栏右侧常驻「展柜」入口 ===== */
.gallery-entry {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 56rpx;
    padding: 0 16rpx;
    box-sizing: border-box;
    border: 2rpx solid #24201f;
    border-radius: 999rpx;
    background: #ffd34e;
    box-shadow: 2rpx 2rpx 0 #24201f;
    transition: transform 0.12s ease;
}

/* 透明伪元素扩大点击热区（视觉不变，热区上下各 +12rpx、左右各 +10rpx） */
.gallery-entry::after {
    content: "";
    position: absolute;
    inset: -12rpx -10rpx;
}

.gallery-entry--pressed {
    transform: translate(2rpx, 2rpx);
    box-shadow: 0 0 0 #24201f;
}

.gallery-entry__text {
    font-size: 24rpx;
    font-weight: 800;
    line-height: 1;
    letter-spacing: 1rpx;
    color: #24201f;
    white-space: nowrap;
}

@keyframes cardShake {
    0%,
    100% {
        transform: translateX(0) rotateZ(0deg) scale(1);
    }
    25% {
        transform: translateX(-8rpx) rotateZ(-1.2deg) scale(1.01);
    }
    75% {
        transform: translateX(8rpx) rotateZ(1.2deg) scale(1.01);
    }
}
</style>
