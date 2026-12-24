<template>
    <view class="rl-page">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
        <!-- 通用顶栏（mode=fish 摸鱼模式 / 默认纯属解压） -->
        <TopNavBar title="只想释放" :tag="navTag" variant="cream" @back="goBack" />

        <view class="rl-body">
            <!-- 选机制 -->
            <view v-if="phase === 'pick'" class="rl-pick">
                <!-- 纸质压力滑块：三档情绪色，可滑动或点选 -->
                <view class="rl-score-box" :class="scoreBoxClass">
                    <view class="rl-score-head">
                        <text class="rl-score-label">假装你有这么多内耗</text>
                        <text class="rl-score-band">{{ scoreBandLabel }}</text>
                    </view>
                    <view class="rl-score-display">
                        <text class="rl-score-num">{{ score }}%</text>
                        <text class="rl-score-reshuffle" @click="reshuffleScore">换一个 →</text>
                    </view>
                    <view
                        id="rlRuler"
                        class="rl-ruler"
                        @touchstart="onRulerTouchStart"
                        @touchmove.stop.prevent="onRulerTouchMove"
                        @touchend="onRulerTouchEnd"
                        @touchcancel="onRulerTouchEnd"
                    >
                        <view class="rl-ruler-ticks"></view>
                        <view
                            class="rl-ruler-fill"
                            :style="{ width: score + '%' }"
                        ></view>
                        <view
                            class="rl-ruler-thumb"
                            :style="{ left: score + '%' }"
                        >
                            <view class="rl-ruler-thumb-flag"></view>
                        </view>
                    </view>
                    <view class="rl-ruler-scale">
                        <text>0</text>
                        <text>25</text>
                        <text>50</text>
                        <text>75</text>
                        <text>100</text>
                    </view>
                    <view class="rl-presets">
                        <view
                            v-for="preset in SCORE_PRESETS"
                            :key="preset.label"
                            class="rl-preset"
                            :class="[
                                `rl-preset--${preset.tone}`,
                                { 'is-active': score === preset.value },
                            ]"
                            @click="setPreset(preset.value)"
                        >
                            <text class="rl-preset-label">{{ preset.label }}</text>
                            <text class="rl-preset-value">{{ preset.value }}%</text>
                        </view>
                    </view>
                </view>

                <text v-if="isFishMode" class="rl-fish-hint">摸鱼模式 · 已默认选好摸狗狗，点「开始释放」直接开摸</text>
                <text class="rl-section-label">选一个释放器</text>
                <view class="rl-mech-grid">
                    <view
                        class="rl-mech"
                        :class="{ 'is-active': selectedMech === 'campfire' }"
                        :style="{ background: MECH_BG.campfire }"
                        @click="select('campfire')"
                    >
                        <image
                            class="rl-mech-icon rl-mech-icon--img"
                            src="/static/release/mech-campfire.png"
                            mode="aspectFit"
                        />
                        <text class="rl-mech-name">篝火</text>
                        <text class="rl-mech-desc">烧个干净</text>
                    </view>
                    <view
                        class="rl-mech"
                        :class="{ 'is-active': selectedMech === 'bubbles' }"
                        :style="{ background: MECH_BG.bubbles }"
                        @click="select('bubbles')"
                    >
                        <image class="rl-mech-icon rl-mech-icon--img" src="/static/release/mech-bubbles.png" mode="aspectFit" />
                        <text class="rl-mech-name">泡泡纸</text>
                        <text class="rl-mech-desc">逐个捏爆</text>
                    </view>
                    <view
                        class="rl-mech"
                        :class="{ 'is-active': selectedMech === 'tub' }"
                        :style="{ background: MECH_BG.tub }"
                        @click="select('tub')"
                    >
                        <image class="rl-mech-icon rl-mech-icon--img" src="/static/release/mech-tub.png" mode="aspectFit" />
                        <text class="rl-mech-name">水槽</text>
                        <text class="rl-mech-desc">拔塞放掉</text>
                    </view>
                    <view
                        class="rl-mech"
                        :class="{ 'is-active': selectedMech === 'puppy' }"
                        :style="{ background: MECH_BG.puppy }"
                        @click="select('puppy')"
                    >
                        <image class="rl-mech-icon rl-mech-icon--img" src="/static/release/mech-puppy.png" mode="aspectFit" />
                        <text class="rl-mech-name">摸狗狗</text>
                        <text class="rl-mech-desc">摸摸狗头</text>
                    </view>
                    <view
                        class="rl-mech"
                        :class="{ 'is-active': selectedMech === 'paper' }"
                        :style="{ background: MECH_BG.paper }"
                        @click="select('paper')"
                    >
                        <image class="rl-mech-icon rl-mech-icon--img" src="/static/release/mech-paper.png" mode="aspectFit" />
                        <text class="rl-mech-name">撕纸团</text>
                        <text class="rl-mech-desc">撕碎烦恼</text>
                    </view>
                    <view
                        class="rl-mech"
                        :class="{ 'is-active': selectedMech === 'bug' }"
                        :style="{ background: MECH_BG.bug }"
                        @click="select('bug')"
                    >
                        <image class="rl-mech-icon rl-mech-icon--img" src="/static/release/mech-bug.png" mode="aspectFit" />
                        <text class="rl-mech-name">拍扁小虫</text>
                        <text class="rl-mech-desc">拍走内耗</text>
                    </view>
                    <view
                        class="rl-mech"
                        :class="{ 'is-active': selectedMech === 'balloon' }"
                        :style="{ background: MECH_BG.balloon }"
                        @click="select('balloon')"
                    >
                        <image class="rl-mech-icon rl-mech-icon--img" src="/static/release/mech-balloon.png" mode="aspectFit" />
                        <text class="rl-mech-name">戳气球</text>
                        <text class="rl-mech-desc">戳破内耗</text>
                    </view>
                    <view
                        class="rl-mech rl-mech-random"
                        :style="{ background: DEFAULT_BG }"
                        @click="selectRandom"
                    >
                        <image class="rl-mech-icon rl-mech-icon--img" src="/static/release/mech-random.png" mode="aspectFit" />
                        <text class="rl-mech-name">随机</text>
                        <text class="rl-mech-desc">交给运气</text>
                    </view>
                </view>

                <view v-if="selectedMech" class="rl-start" @click="confirmStart">
                    <text>开始释放 →</text>
                </view>
            </view>

            <!-- 释放中 -->
            <view v-else-if="phase === 'playing'" class="rl-play">
                <ReleaseMachine
                    :score="score"
                    :mechanism="mechanism"
                    @cleared="onCleared"
                />
            </view>

            <!-- 治愈海报 -->
            <view v-else-if="phase === 'healing' && combo" class="rl-heal">
                <ReleasePoster
                    :message="combo.msg"
                    :confetti-theme="combo.theme.id"
                />
                <view class="rl-again" @click="reset">再来一次</view>
            </view>
        </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="pickGuideVisible"
            :steps="pickGuideSteps"
            storage-key="neihao_guide_release_pick_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="pickGuideVisible = false"
            @skip="pickGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, getCurrentInstance } from "vue";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import TopNavBar from "@/components/top-nav-bar.vue";
import ReleaseMachine from "@/components/release-machine.vue";
import ReleasePoster from "@/components/release-poster.vue";
import { useRelease } from "@/composables/use-release";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

type Mech = "campfire" | "bubbles" | "tub" | "puppy" | "paper" | "bug" | "balloon";

const phase = ref<"pick" | "playing" | "healing">("pick");
const mechanism = ref<Mech>("campfire");
const selectedMech = ref<Mech | null>(null);
const score = ref(70);
const { combo, randomize } = useRelease();

// ===== 新手漫游引导（一次性；仅首次进入 pick 判定） =====
const PICK_GUIDE_KEY = "neihao_guide_release_pick_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const pickGuideVisible = ref(false);
const pickGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".rl-score-box",
        text: "先假装给今天打个内耗分：拖滑块，或点下面的低 / 中 / 高。",
    },
    {
        target: ".rl-mech-grid",
        text: "挑一个释放器——都是解压小游戏；选好后下面会出现「开始释放」，点它开玩。",
    },
]);

// ===== 摸鱼模式落点（首页「摸鱼模式」入口带 mode=fish） =====
const isFishMode = ref(false);
const navTag = computed(() => (isFishMode.value ? "摸鱼模式" : "纯属解压"));

onLoad((query) => {
    const mode = query && (query as any).mode;
    if (mode === "fish") {
        isFishMode.value = true;
        selectedMech.value = "puppy";
    }
});

// 预设档位：低 20% / 中 55% / 高 90%（保留三档情绪色）
const SCORE_PRESETS = [
    { label: "低", value: 20, tone: "low" },
    { label: "中", value: 55, tone: "mid" },
    { label: "高", value: 90, tone: "high" },
] as const;

const clampScore = (value: number) =>
    Math.min(100, Math.max(0, Math.round(value)));

// 三档背景（与 release-machine 视觉一致）
const MECH_BG: Record<Mech, string> = {
    campfire:
        "radial-gradient(ellipse at 80% 0%, rgba(255,180,100,0.22) 0%, transparent 55%), radial-gradient(ellipse at 0% 100%, rgba(255,80,40,0.14) 0%, transparent 50%), linear-gradient(135deg, #fffaf4 0%, #fff3e0 100%)",
    bubbles:
        "radial-gradient(ellipse at 20% 10%, rgba(120,200,255,0.20) 0%, transparent 50%), radial-gradient(ellipse at 100% 100%, rgba(180,130,255,0.14) 0%, transparent 55%), linear-gradient(135deg, #f8faff 0%, #efeaff 100%)",
    tub:
        "radial-gradient(ellipse at 0% 0%, rgba(80,200,190,0.22) 0%, transparent 50%), radial-gradient(ellipse at 100% 100%, rgba(60,120,200,0.14) 0%, transparent 55%), linear-gradient(135deg, #f2fffd 0%, #e7f3ff 100%)",
    puppy:
        "radial-gradient(ellipse at 80% 0%, rgba(255,200,110,0.22) 0%, transparent 55%), radial-gradient(ellipse at 0% 100%, rgba(240,170,80,0.14) 0%, transparent 50%), linear-gradient(135deg, #fff9ef 0%, #fdf0da 100%)",
    paper:
        "radial-gradient(ellipse at 20% 0%, rgba(255,214,160,0.26) 0%, transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(210,180,120,0.16) 0%, transparent 50%), linear-gradient(135deg, #fffbf2 0%, #f4e8d2 100%)",
    bug:
        "radial-gradient(ellipse at 80% 0%, rgba(130,220,170,0.24) 0%, transparent 55%), radial-gradient(ellipse at 0% 100%, rgba(90,190,150,0.14) 0%, transparent 50%), linear-gradient(135deg, #f6fff9 0%, #e4f6ec 100%)",
    balloon:
        "radial-gradient(ellipse at 20% 0%, rgba(255,160,180,0.24) 0%, transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(255,200,120,0.14) 0%, transparent 50%), linear-gradient(135deg, #fff8fa 0%, #ffedf2 100%)",
};
const DEFAULT_BG =
    "radial-gradient(ellipse at 50% 0%, rgba(255,102,89,0.14) 0%, transparent 60%), linear-gradient(135deg, #fff7f4 0%, #fbeae4 100%)";

// 假装内耗档位：低/中/高三档情绪色（纸质底，不再用深色渐变块）
const scoreBoxClass = computed(() => {
    const s = score.value;
    if (s >= 70) return "rl-score-fever";
    if (s >= 40) return "rl-score-neon";
    return "rl-score-faded";
});

const scoreBandLabel = computed(() => {
    const s = score.value;
    if (s >= 70) return "压力 · 高";
    if (s >= 40) return "压力 · 中";
    return "压力 · 低";
});

// ===== 纸质刻度尺滑动交互 =====
const instance = getCurrentInstance();
let rulerLeft = 0;
let rulerWidth = 0;
let rulerTouching = false;

function measureRuler() {
    try {
        const query = uni.createSelectorQuery() as any;
        if (instance) query.in(instance.proxy as any);
        query
            .select("#rlRuler")
            .boundingClientRect((rect: any) => {
                if (rect && rect.width > 0) {
                    rulerLeft = rect.left;
                    rulerWidth = rect.width;
                }
            })
            .exec();
    } catch {
        // 非小程序端量不到时退回点选/点击位置
    }
}

function updateScoreFromClientX(clientX: number) {
    if (!rulerWidth) return;
    const ratio = (clientX - rulerLeft) / rulerWidth;
    score.value = clampScore(ratio * 100);
}

function onRulerTouchStart(event: any) {
    rulerTouching = true;
    measureRuler();
    const touch = event.touches && event.touches[0];
    if (touch) updateScoreFromClientX(touch.clientX);
}

function onRulerTouchMove(event: any) {
    if (!rulerTouching) return;
    const touch = event.touches && event.touches[0];
    if (touch) updateScoreFromClientX(touch.clientX);
}

function onRulerTouchEnd() {
    rulerTouching = false;
}

function setPreset(value: number) {
    score.value = value;
}

function reshuffleScore() {
    score.value = 10 + Math.floor(Math.random() * 86);
}

onMounted(() => {
    score.value = 10 + Math.floor(Math.random() * 86); // 10 ~ 95（三档都能摇到）
    measureRuler();
    nextTick(() => {
        if (phase.value !== "pick") return;
        if (hasSeenGuide(PICK_GUIDE_KEY)) return;
        pickGuideVisible.value = true;
    });
});

const select = (m: Mech) => {
    selectedMech.value = m;
};

const selectRandom = () => {
    const pool: Mech[] = ["campfire", "bubbles", "tub", "puppy", "paper", "bug", "balloon"];
    selectedMech.value = pool[Math.floor(Math.random() * pool.length)];
};

const confirmStart = () => {
    if (!selectedMech.value) return;
    mechanism.value = selectedMech.value;
    phase.value = "playing";
};

const onCleared = () => {
    try { uni.vibrateLong(); } catch {}
    randomize();
    phase.value = "healing";
};

const reset = () => {
    phase.value = "pick";
    selectedMech.value = null;
    reshuffleScore();
};

const goBack = () => {
    if (getCurrentPages().length <= 1) {
        uni.reLaunch({ url: "/pages/home/index" });
        return;
    }
    uni.navigateBack({
        fail: () => uni.reLaunch({ url: "/pages/home/index" }),
    });
};

onShareAppMessage(() => ({
    title: "不想答题？来捏个泡泡，把内耗放掉",
    path: "/pages/release/index",
}));

onShareTimeline(() => ({
    title: "不想答题？来捏个泡泡，把内耗放掉",
}));
</script>

<style>
page {
    background-color: #FFF6EA;
}
</style>

<style scoped>
.rl-page {
    background-color: #FFF6EA;
    min-height: 100vh;
    color: #24201F;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    position: relative;
}
.page-paper-bg {
    position: absolute;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    pointer-events: none;
}
.page-paper-glow {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 380rpx;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(180deg, #FFEEC6 0%, rgba(255, 238, 198, 0) 100%);
}
.rl-body {
    position: relative;
    z-index: 1;
    padding: 28rpx 48rpx 80rpx;
}

/* 纸质刻度尺 / 压力滑块（低-暖灰 / 中-粉 / 高-珊瑚微颤，三档情绪色） */
.rl-score-box {
    display: flex;
    flex-direction: column;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    padding: 28rpx 24rpx 24rpx;
    margin-bottom: 40rpx;
    transition: background-color 0.3s ease;
    background: #FFFDF8;
}
.rl-score-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12rpx;
}
.rl-score-band {
    padding: 4rpx 12rpx;
    border: 2rpx solid currentColor;
    border-radius: 999rpx;
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
    line-height: 1.3;
    color: #6F645C;
}
.rl-score-display {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16rpx;
    margin-top: 8rpx;
}
.rl-score-label {
    font-size: 20rpx;
    color: #6F645C;
    letter-spacing: 2rpx;
    font-weight: 700;
}
.rl-score-num {
    font-size: 76rpx;
    font-weight: 900;
    line-height: 1.05;
    letter-spacing: -2rpx;
    color: #24201F;
}
.rl-score-reshuffle {
    margin-bottom: 12rpx;
    font-size: 22rpx;
    font-weight: 700;
    color: #FF6659;
    letter-spacing: 1rpx;
}
.rl-score-reshuffle:active {
    opacity: 0.6;
}

/* 刻度尺 */
.rl-ruler {
    position: relative;
    height: 76rpx;
    margin-top: 16rpx;
    touch-action: none;
}
.rl-ruler-ticks {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 16rpx;
    height: 24rpx;
    background-image: repeating-linear-gradient(
        90deg,
        #24201F 0,
        #24201F 2rpx,
        transparent 2rpx,
        transparent 20rpx
    );
    opacity: 0.45;
}
.rl-ruler::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 14rpx;
    height: 4rpx;
    background: #24201F;
}
.rl-ruler-fill {
    position: absolute;
    left: 0;
    bottom: 14rpx;
    height: 4rpx;
    background: #6F645C;
    max-width: 100%;
    transition: background-color 0.3s ease;
}
.rl-ruler-thumb {
    position: absolute;
    bottom: 0;
    width: 0;
    height: 100%;
    transform: translateX(-50%);
    transition: left 0.12s linear;
}
.rl-ruler-thumb-flag {
    position: absolute;
    left: -12rpx;
    bottom: 6rpx;
    width: 24rpx;
    height: 44rpx;
    border: 2rpx solid #24201F;
    box-shadow: 2rpx 2rpx 0 #24201F;
    background: #6F645C;
}
.rl-ruler-thumb-flag::before {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 4rpx;
    height: 20rpx;
    margin: -10rpx 0 0 -2rpx;
    background: #FFFDF8;
}
.rl-ruler-scale {
    display: flex;
    justify-content: space-between;
    margin-top: 2rpx;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 16rpx;
    color: #6F645C;
    letter-spacing: 1rpx;
}
.rl-presets {
    display: flex;
    gap: 12rpx;
    margin-top: 22rpx;
}
.rl-preset {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 8rpx;
    padding: 14rpx 6rpx;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    background: #FFFDF8;
    color: #24201F;
    box-shadow: 4rpx 4rpx 0 #24201F;
    box-sizing: border-box;
    transition: transform 0.12s ease, box-shadow 0.12s ease;
}
.rl-preset:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
.rl-preset-label {
    font-size: 22rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}
.rl-preset-value {
    font-size: 18rpx;
    font-weight: 700;
    color: #6F645C;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}
.rl-preset--low.is-active {
    background: #FFD34E;
    border-color: #24201F;
    color: #24201F;
}
.rl-preset--mid.is-active {
    background: #FFB8C8;
    border-color: #24201F;
    color: #24201F;
}
.rl-preset--high.is-active {
    background: #FF6659;
    border-color: #24201F;
    color: #FFFDF8;
}
.rl-preset.is-active .rl-preset-value {
    color: rgba(36, 32, 31, 0.65);
}
.rl-preset--high.is-active .rl-preset-value {
    color: rgba(255, 253, 248, 0.85);
}

/* 三档情绪色（奶油底） */
.rl-score-box.rl-score-faded {
    background: #F4EDE2;
}
.rl-score-box.rl-score-faded .rl-score-num,
.rl-score-box.rl-score-faded .rl-score-label {
    color: #6F645C;
}
.rl-score-box.rl-score-neon {
    background: #FFF0F3;
}
.rl-score-box.rl-score-neon .rl-score-num {
    color: #24201F;
    text-shadow: 3rpx 3rpx 0 #FFB8C8;
}
.rl-score-box.rl-score-neon .rl-score-label,
.rl-score-box.rl-score-neon .rl-score-band {
    color: #6F645C;
}
.rl-score-box.rl-score-neon .rl-ruler-fill,
.rl-score-box.rl-score-neon .rl-ruler-thumb-flag {
    background: #FFB8C8;
}
.rl-score-box.rl-score-fever {
    background: #FFF2EC;
    animation: rlFeverShake 0.15s ease infinite alternate;
}
.rl-score-box.rl-score-fever .rl-score-num {
    color: #FF6659;
    text-shadow: 3rpx 3rpx 0 rgba(255, 102, 89, 0.2);
}
.rl-score-box.rl-score-fever .rl-score-label,
.rl-score-box.rl-score-fever .rl-score-band,
.rl-score-box.rl-score-fever .rl-score-reshuffle {
    color: #FF6659;
}
.rl-score-box.rl-score-fever .rl-ruler-fill,
.rl-score-box.rl-score-fever .rl-ruler-thumb-flag {
    background: #FF6659;
}
@keyframes rlFeverShake {
    0% { transform: translate(0, 0); }
    25% { transform: translate(-1rpx, 1rpx); }
    50% { transform: translate(1rpx, -1rpx); }
    75% { transform: translate(-1rpx, -1rpx); }
    100% { transform: translate(1rpx, 1rpx); }
}

/* 机制选择 */
.rl-fish-hint {
    display: block;
    margin-bottom: 12rpx;
    padding: 12rpx 20rpx;
    font-size: 20rpx;
    font-weight: 700;
    color: #24201F;
    background: #FFF4DC;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    box-shadow: 4rpx 4rpx 0 #24201F;
    letter-spacing: 1rpx;
}
.rl-section-label {
    font-size: 20rpx;
    font-weight: 700;
    color: #6F645C;
    letter-spacing: 3rpx;
    margin-bottom: 20rpx;
    display: block;
}
.rl-mech-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20rpx;
}
.rl-mech {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    box-shadow: 4rpx 4rpx 0 #24201F;
    padding: 32rpx 20rpx;
    transition: box-shadow 0.15s ease, transform 0.15s ease;
}
.rl-mech:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
.rl-mech.is-active {
    border-color: #24201F;
    box-shadow: 0 0 0 4rpx #FFD34E, 4rpx 4rpx 0 #24201F;
}
.rl-mech-icon {
    font-size: 56rpx;
    line-height: 1;
}
.rl-mech-icon--img {
    width: 60rpx;
    height: 60rpx;
    display: block;
}
.rl-mech-name {
    font-size: 28rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 2rpx;
}
.rl-mech-desc {
    font-size: 18rpx;
    color: #6F645C;
    letter-spacing: 1rpx;
}
.rl-mech-random {
    /* 7 机制 + 随机 = 8 格，4×2 排满，不再跨列 */
}

/* 开始释放 */
.rl-start {
    margin-top: 32rpx;
    padding: 26rpx;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFD34E;
    color: #24201F;
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
    animation: rlStartIn 0.3s ease;
}
.rl-start:active {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
@keyframes rlStartIn {
    from { opacity: 0; transform: translateY(12rpx); }
    to { opacity: 1; transform: translateY(0); }
}

/* 释放中 */
.rl-play {
    padding-top: 8rpx;
}

/* 治愈海报 */
.rl-heal {
    display: flex;
    flex-direction: column;
    padding-top: 8rpx;
}
.rl-again {
    margin-top: 16rpx;
    padding: 22rpx;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFD34E;
    color: #24201F;
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
}
.rl-again:active {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}

@media (prefers-reduced-motion: reduce) {
    .rl-score-box.rl-score-fever,
    .rl-start {
        animation: none !important;
    }
}
</style>
