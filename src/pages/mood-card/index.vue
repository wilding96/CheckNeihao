<template>
    <view class="draw-page">
        <view class="draw-glow draw-glow--warm" />
        <view class="draw-glow draw-glow--cool" />

        <view class="draw-header">
            <view class="header-top">
                <text class="eyebrow">NEI HAO · 每日一张</text>
                <text class="date">{{ dateLabel }}</text>
            </view>
            <text class="title">{{ headerTitle }}</text>
            <view v-if="!tutorialDone" class="tutorial-track">
                <view
                    class="tutorial-dot"
                    :class="{ 'tutorial-dot--done': tutorialProgress >= 1 }"
                />
                <view
                    class="tutorial-dot"
                    :class="{ 'tutorial-dot--done': tutorialProgress >= 2 }"
                />
                <text class="tutorial-text">
                    教程 {{ tutorialProgress }} / 2
                </text>
            </view>
        </view>

        <view class="card-area">
            <view
                class="card-stage"
                :class="{
                    'card-stage--drawing': phase === 'drawing',
                    'card-stage--flat': side === 'front',
                }"
                @click="onCardStageTap"
                @touchstart="onTouchStart"
                @touchmove="onTouchMove"
                @touchend="onTouchEnd"
                @touchcancel="onTouchEnd"
            >
                <view class="card-tilt" :style="tiltStyle">
                    <MoodCardView
                        :card="activeCard"
                        :side="side"
                        :width="600"
                        @flip="onFlip"
                        @update-card="onCardUpdate"
                    />
                </view>
                <view
                    v-if="phase === 'idle'"
                    class="draw-entry"
                    @click.stop="onCardStageTap"
                >
                    <view class="draw-entry__halo" />
                    <view class="draw-entry__stamp">
                        <text class="draw-entry__word">抽</text>
                    </view>
                    <text class="draw-entry__label">
                        {{
                            tutorialDone
                                ? "今日份 · 点卡片抽卡"
                                : "教程 · 点卡片开始"
                        }}
                    </text>
                </view>
            </view>
            <text class="hint">{{ hint }}</text>
        </view>

        <view class="actions">
            <button
                v-if="phase === 'idle'"
                class="primary"
                @click="draw"
            >
                {{ drawButtonLabel }}
            </button>
            <button
                v-else-if="phase === 'drawing'"
                class="primary primary--disabled"
                disabled
            >
                翻牌中...
            </button>
            <button
                v-else-if="phase === 'revealed'"
                class="primary"
                @click="collect"
            >
                {{ collectButtonLabel }}
            </button>
            <button v-else class="primary" @click="goGallery">
                去展柜看看
            </button>
            <view
                v-if="phase === 'revealed' || phase === 'finished'"
                class="secondary-row"
            >
                <text class="secondary" @click="toggleSide">
                    看看卡片背面
                </text>
                <text
                    v-if="activeCard"
                    class="secondary"
                    @click="saveShareImage"
                >
                    {{ savingPoster ? "正在生成…" : "保存分享图" }}
                </text>
            </view>
        </view>

        <MoodCardPoster ref="posterRef" :card="activeCard" />

        <view class="preload" aria-hidden="true">
            <image
                :src="MOOD_CARD_TEMPLATES.normal.frontImage"
                mode="aspectFill"
            />
            <image :src="MOOD_CARD_TEMPLATES.egg.frontImage" mode="aspectFill" />
            <image :src="MOOD_CARD_BACK_IMAGE" mode="aspectFill" />
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { onHide, onShareAppMessage, onShow } from "@dcloudio/uni-app";
import MoodCardView from "@/components/mood-card.vue";
import MoodCardPoster from "@/components/mood-card-poster.vue";
import {
    MOOD_CARD_BACK_IMAGE,
    MOOD_CARD_TEMPLATES,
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
    moodDateLabel,
    patchStoredMoodCard,
    saveMoodCards,
} from "@/composables/use-mood-cards";
import { useCardTilt } from "@/composables/use-card-tilt";

type DrawPhase = "idle" | "drawing" | "revealed" | "finished";

const cards = ref<MoodCard[]>([]);
const activeCard = ref<MoodCard | null>(null);
const phase = ref<DrawPhase>("idle");
const side = ref<"front" | "back">("back");
const justCompletedTutorial = ref(false);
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
const tutorialProgress = computed(() => {
    if (
        activeCard.value?.source === "tutorial" &&
        activeCard.value.kind === "normal" &&
        phase.value !== "idle" &&
        phase.value !== "finished"
    ) {
        return 1;
    }
    return tutorialStage.value === "normal" ? 1 : 2;
});
const todayCard = computed(() => getTodayDailyCard(cards.value));
const dateLabel = moodDateLabel();

const headerTitle = computed(() => {
    if (phase.value === "drawing") return "正在翻开";
    if (phase.value === "revealed") {
        if (activeCard.value?.kind === "duo") return "抽到了双宠彩蛋卡";
        return activeCard.value?.kind === "egg"
            ? "抽到了彩蛋卡"
            : "抽到了普通卡";
    }
    if (phase.value === "finished") {
        return activeCard.value?.source === "tutorial"
            ? "教程完成"
            : "今天的心情卡";
    }
    if (!tutorialDone.value) {
        return tutorialStage.value === "normal"
            ? "先抽一张普通卡"
            : "再抽一张彩蛋卡";
    }
    return "今日心情卡 · 待抽取";
});

const drawButtonLabel = computed(() => {
    if (!tutorialDone.value) {
        return tutorialStage.value === "normal"
            ? "抽第一张普通卡"
            : "抽第二张彩蛋卡";
    }
    return "抽一张今日心情卡";
});

const collectButtonLabel = computed(() => {
    if (activeCard.value?.kind === "duo") return "收下双宠彩蛋卡";
    return activeCard.value?.kind === "egg" ? "收下彩蛋卡" : "收下这张卡";
});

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
    if (!tutorialDone.value) {
        return tutorialStage.value === "normal"
            ? "第一次见面，用两张卡熟悉一下流程"
            : "教程第二张固定是彩蛋卡，正式版每天只抽一次";
    }
    if (justCompletedTutorial.value) {
        return "教程完成，今天还可以抽一张";
    }
    return "点卡片上的「抽」，或点下方按钮";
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

    let kind: MoodCardKind;
    let source: MoodCardSource;
    if (!tutorialDone.value) {
        kind = tutorialStage.value === "normal" ? "normal" : "egg";
        source = "tutorial";
    } else {
        kind = resolveMoodCardKind(cards.value.length + 1, new Date());
        source = "daily";
        justCompletedTutorial.value = false;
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
            justCompletedTutorial.value = true;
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
    min-height: calc(
        100vh - var(--window-top, 0px) - var(--window-bottom, 0px)
    );
    padding: 28rpx 40rpx 54rpx;
    box-sizing: border-box;
    overflow: hidden;
    background:
        radial-gradient(circle at 50% 12%, #fffaf0 0%, rgba(255, 250, 240, 0) 46%),
        linear-gradient(160deg, #f7efe6 0%, #f1e8e9 48%, #e9e2ec 100%);
    color: #2c2722;
}

.draw-glow {
    position: absolute;
    width: 520rpx;
    height: 520rpx;
    border-radius: 50%;
    pointer-events: none;
}

.draw-glow--warm {
    top: -180rpx;
    right: -190rpx;
    background: radial-gradient(circle, rgba(255, 210, 168, 0.55) 0%, rgba(255, 210, 168, 0) 70%);
}

.draw-glow--cool {
    bottom: -220rpx;
    left: -200rpx;
    background: radial-gradient(circle, rgba(196, 190, 240, 0.45) 0%, rgba(196, 190, 240, 0) 70%);
}

.draw-header {
    position: relative;
    z-index: 1;
}

.header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.eyebrow {
    font-size: 20rpx;
    letter-spacing: 4rpx;
    color: #9b8d80;
}

.date {
    font-size: 20rpx;
    color: #a79a8d;
}

.title {
    display: block;
    margin-top: 14rpx;
    font-size: 48rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
}

.tutorial-track {
    display: flex;
    align-items: center;
    gap: 10rpx;
    margin-top: 18rpx;
}

.tutorial-dot {
    width: 40rpx;
    height: 6rpx;
    border-radius: 999rpx;
    background: rgba(116, 103, 93, 0.18);
    transition: background 0.3s ease;
}

.tutorial-dot--done {
    background: #cc4b37;
}

.tutorial-text {
    margin-left: 6rpx;
    font-size: 20rpx;
    color: #9b8d80;
}

.card-area {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 34rpx 0 18rpx;
}

.card-stage {
    position: relative;
    perspective: 1800rpx;
    transform: rotateX(3deg) rotateY(-7deg);
    transform-origin: center center;
    animation: cardFloat 4.6s ease-in-out infinite;
    transition: transform 0.55s ease;
}

.card-tilt {
    transform-style: preserve-3d;
    transition: transform 0.16s ease-out;
    will-change: transform;
}

.card-stage--flat {
    transform: rotateX(0deg) rotateY(0deg);
    animation: none;
}

.card-stage--drawing {
    animation: cardShake 0.42s ease-in-out infinite;
}

.draw-entry {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;
}

.draw-entry__halo {
    position: absolute;
    width: 300rpx;
    height: 300rpx;
    border-radius: 50%;
    background: radial-gradient(
        circle,
        rgba(255, 224, 168, 0.55) 0%,
        rgba(255, 224, 168, 0) 70%
    );
    animation: drawHalo 3.2s ease-in-out infinite;
}

.draw-entry__stamp {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 180rpx;
    height: 180rpx;
    border: 3rpx dashed rgba(255, 248, 236, 0.9);
    border-radius: 50%;
    background: rgba(44, 39, 34, 0.42);
    box-shadow:
        0 0 44rpx rgba(255, 210, 150, 0.5),
        inset 0 0 32rpx rgba(255, 240, 210, 0.22);
}

.draw-entry__stamp::after {
    content: "";
    position: absolute;
    top: -14rpx;
    right: -14rpx;
    bottom: -14rpx;
    left: -14rpx;
    border: 2rpx solid rgba(255, 240, 206, 0.55);
    border-radius: 50%;
    animation: drawRing 2.8s ease-out infinite;
}

.draw-entry__word {
    font-size: 68rpx;
    font-weight: 700;
    line-height: 1;
    color: #fff8ea;
    text-shadow:
        0 0 12rpx rgba(255, 226, 160, 0.9),
        0 0 28rpx rgba(255, 190, 120, 0.6);
}

.draw-entry__label {
    position: relative;
    margin-top: 30rpx;
    padding: 10rpx 24rpx;
    border-radius: 999rpx;
    background: rgba(44, 39, 34, 0.55);
    color: #fff5e6;
    font-size: 22rpx;
    letter-spacing: 2rpx;
}

.hint {
    margin-top: 34rpx;
    font-size: 23rpx;
    letter-spacing: 1rpx;
    color: #8c7f73;
    text-align: center;
}

.actions {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18rpx;
}

.primary {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 540rpx;
    height: 98rpx;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 999rpx;
    background: #2c2722;
    color: #fff8ee;
    font-size: 29rpx;
    font-weight: 600;
    letter-spacing: 1rpx;
    box-shadow: 0 16rpx 34rpx rgba(54, 42, 34, 0.22);
}

.primary::after {
    border: none;
}

.primary--disabled {
    opacity: 0.55;
}

.secondary {
    font-size: 23rpx;
    color: #8c7f73;
    text-decoration: underline;
    text-underline-offset: 6rpx;
}

.secondary-row {
    display: flex;
    align-items: center;
    gap: 36rpx;
}

.preload {
    position: fixed;
    top: -10rpx;
    left: -10rpx;
    width: 1px;
    height: 1px;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
}

.preload image {
    width: 1px;
    height: 1px;
}

@keyframes cardFloat {
    0%,
    100% {
        transform: translateY(0) rotateX(3deg) rotateY(-7deg);
    }
    50% {
        transform: translateY(-16rpx) rotateX(5deg) rotateY(-4deg);
    }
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

@keyframes drawHalo {
    0%,
    100% {
        opacity: 0.5;
        transform: scale(0.94);
    }
    50% {
        opacity: 0.95;
        transform: scale(1.06);
    }
}

@keyframes drawRing {
    0% {
        opacity: 0.8;
        transform: scale(0.9);
    }
    80%,
    100% {
        opacity: 0;
        transform: scale(1.25);
    }
}
</style>
