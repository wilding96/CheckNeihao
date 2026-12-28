<template>
    <view class="done-host">
    <view class="done-screen animate-fade">
        <!-- 大标题 + 黄色 swoosh 下划线 -->
        <view class="done-title-wrap">
            <text class="done-title">挑战完成!</text>
            <view class="done-swoosh"></view>
        </view>

        <!-- 仓鼠 + 彩纸装饰 + 白色气泡 -->
        <view class="done-stage">
            <!-- 彩纸 / 星星（CSS 装饰，还原设计稿氛围） -->
            <view class="done-confetti" aria-hidden="true">
                <view class="cf cf-1"></view>
                <view class="cf cf-2"></view>
                <view class="cf cf-3"></view>
                <view class="cf cf-4"></view>
                <view class="cf cf-5"></view>
                <view class="cf cf-6"></view>
                <view class="cf cf-7"></view>
                <view class="cf cf-8"></view>
                <view class="done-ray done-ray--l1"></view>
                <view class="done-ray done-ray--l2"></view>
                <view class="done-ray done-ray--r1"></view>
                <view class="done-ray done-ray--r2"></view>
                <text class="done-star done-star--1">✦</text>
                <text class="done-star done-star--2">★</text>
            </view>

            <image class="done-hamster" :src="HAPPY_MASCOT_SRC" mode="widthFix" />

            <view class="done-bubble">
                <text class="done-bubble-line">在内耗的路上</text>
                <text class="done-bubble-line">你又前进了一步！</text>
            </view>

            <!-- 亲手盖章：绝对定位覆盖层，不参与文档流（层透传触摸，只有印章本体可点） -->
            <view v-if="sealParticles.length" class="seal-particles" aria-hidden="true">
                <text
                    v-for="p in sealParticles"
                    :key="p.id"
                    class="seal-p"
                    :style="{
                        color: p.color,
                        fontSize: p.size + 'rpx',
                        animationDelay: (p.i * 30) + 'ms',
                        '--dx': p.dx + 'rpx',
                        '--dy': p.dy + 'rpx',
                        '--ex': p.ex + 'rpx',
                        '--ey': p.ey + 'rpx',
                        '--rot': p.rot + 'deg',
                        '--i': p.i,
                    }"
                >{{ p.char }}</text>
            </view>
            <view class="seal-layer">
                <view
                    class="seal-stamp"
                    :class="'seal-stamp--' + sealPhase"
                    role="button"
                    @click.stop="onSealTap"
                >
                    <text class="seal-stamp-main">打卡成功</text>
                    <text v-if="streakCount > 0" class="seal-stamp-sub">连续 {{ displayStreak }} 天</text>
                </view>
            </view>
        </view>

        <!-- 主按钮：黄色大胶囊 再来一题 -->
        <view class="done-retry" hover-class="done-retry--pressed" @click="$emit('retry')">
            <text class="done-play">▶</text>
            <text class="done-retry-text">再来一题</text>
        </view>

        <!-- 次按钮：白色胶囊 返回首页 -->
        <view class="done-home" hover-class="done-home--pressed" @click="$emit('home')">
            <text class="done-home-icon">🏠</text>
            <text class="done-home-text">返回首页</text>
        </view>

        <!-- 解锁奖励（7/14/30 天）：非首屏骨架，仅在当天有新解锁时显示 -->
        <view v-if="unlocks.length" class="done-unlocks">
            <text class="done-unlocks-title">解锁新奖励</text>
            <view v-for="item in unlocks" :key="item.name" class="done-unlock-item">
                <image class="done-unlock-icon done-unlock-icon--img" :src="item.icon" mode="aspectFit" />
                <text class="done-unlock-name">{{ item.name }}</text>
            </view>
        </view>

        <!-- 右下角像素机器人 + !! -->
        <image class="done-robot" :src="ROBOT_SRC" mode="aspectFit" />
        <image class="done-marks" :src="HERO_MARKS_SRC" mode="aspectFit" />
    </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="completeGuideVisible"
            :steps="completeGuideSteps"
            storage-key="neihao_guide_daily_complete_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="completeGuideVisible = false"
            @skip="completeGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import {
    computed,
    getCurrentInstance,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
} from "vue";
import {
    HAPPY_MASCOT_SRC,
    ROBOT_SRC,
    HERO_MARKS_SRC,
} from "@/data/home-art";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";
import { sfx } from "@/utils/sfx";

const props = withDefaults(
    defineProps<{
        unlocks: { name: string; icon: string }[];
        /** 当前连续打卡天数（印章「连续 N 天」；<=0 时不显示第二行） */
        streak?: number;
    }>(),
    { streak: 0 },
);

defineEmits<{
    (e: "retry"): void;
    (e: "home"): void;
}>();

// ===== 亲手盖章：idle → stamping → stamped =====
type SealPhase = "idle" | "stamping" | "stamped";

/** H5 可探测 prefers-reduced-motion；MP 无可靠接口，默认不降级（靠 CSS 媒体查询收敛动画） */
function prefersReducedMotion(): boolean {
    try {
        return (
            typeof window !== "undefined" &&
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        );
    } catch {
        return false;
    }
}

const reduceMotion = prefersReducedMotion();
const AUTO_SEAL_MS = 3000;
const STAMP_PHASE_MS = 420;
const SEAL_COUNT_DURATION_MS = 700;
const SEAL_PARTICLE_MS = 1400;

const streakCount = computed(() => {
    const n = Math.floor(Number(props.streak) || 0);
    return n > 0 ? n : 0;
});

// 同步初始化：reduced-motion 直接终态（不启计时器、不播动画）
const sealPhase = ref<SealPhase>(reduceMotion ? "stamped" : "idle");
const displayStreak = ref<number>(reduceMotion ? streakCount.value : 0);

interface SealParticle {
    id: number;
    i: number;
    char: string;
    dx: number;
    dy: number;
    ex: number;
    ey: number;
    rot: number;
    size: number;
    color: string;
}

const SEAL_PARTICLE_CHARS = ["✦", "★", "●", "◆", "✧", "■"];
const SEAL_PARTICLE_COLORS = ["#FFD34E", "#FF6659", "#FFB8C8", "#24201F", "#FFA670"];
const sealParticles = ref<SealParticle[]>([]);
let sealParticleSeq = 0;

let autoSealTimer: ReturnType<typeof setTimeout> | null = null;
let phaseTimer: ReturnType<typeof setTimeout> | null = null;
let countTimer: ReturnType<typeof setInterval> | null = null;
let particleTimer: ReturnType<typeof setTimeout> | null = null;

function easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
}

function clearSealTimers() {
    if (autoSealTimer !== null) {
        clearTimeout(autoSealTimer);
        autoSealTimer = null;
    }
    if (phaseTimer !== null) {
        clearTimeout(phaseTimer);
        phaseTimer = null;
    }
    if (countTimer !== null) {
        clearInterval(countTimer);
        countTimer = null;
    }
    if (particleTimer !== null) {
        clearTimeout(particleTimer);
        particleTimer = null;
    }
}

function startSealCountUp() {
    if (countTimer !== null) {
        clearInterval(countTimer);
        countTimer = null;
    }
    const target = streakCount.value;
    if (target <= 0) {
        displayStreak.value = 0;
        return;
    }
    if (reduceMotion) {
        displayStreak.value = target;
        return;
    }
    const start = Date.now();
    countTimer = setInterval(() => {
        const t = Math.min((Date.now() - start) / SEAL_COUNT_DURATION_MS, 1);
        const next = Math.round(target * easeOutCubic(t));
        if (displayStreak.value !== next) displayStreak.value = next;
        if (t >= 1) {
            displayStreak.value = target;
            if (countTimer !== null) {
                clearInterval(countTimer);
                countTimer = null;
            }
        }
    }, 30);
}

function spawnSealParticles() {
    if (reduceMotion) return;
    const list: SealParticle[] = [];
    for (let i = 0; i < 10; i += 1) {
        const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.5;
        const dist = 150 + Math.random() * 130;
        const dx = Math.round(Math.cos(angle) * dist);
        const dy = Math.round(Math.sin(angle) * dist - 40 - Math.random() * 50);
        list.push({
            id: ++sealParticleSeq,
            i,
            char: SEAL_PARTICLE_CHARS[i % SEAL_PARTICLE_CHARS.length],
            dx,
            dy,
            ex: Math.round(dx * 1.18),
            ey: Math.round(dy * 1.18 + 70),
            rot: Math.round((Math.random() - 0.5) * 260),
            size: 22 + Math.round(Math.random() * 14),
            color: SEAL_PARTICLE_COLORS[i % SEAL_PARTICLE_COLORS.length],
        });
    }
    sealParticles.value = list;
    if (particleTimer !== null) clearTimeout(particleTimer);
    particleTimer = setTimeout(() => {
        particleTimer = null;
        sealParticles.value = [];
    }, SEAL_PARTICLE_MS);
}

function triggerStamp(source: "user" | "auto") {
    if (sealPhase.value !== "idle") return;
    if (autoSealTimer !== null) {
        clearTimeout(autoSealTimer);
        autoSealTimer = null;
    }
    sealPhase.value = "stamping";
    if (source === "user") {
        // 手动盖一下：一次轻震 + 印章「叮」（均在点击手势同步栈内）
        try { uni.vibrateShort(); } catch {}
        try { sfx.ding(); } catch {}
    }
    startSealCountUp();
    spawnSealParticles();
    if (phaseTimer !== null) clearTimeout(phaseTimer);
    phaseTimer = setTimeout(() => {
        phaseTimer = null;
        if (sealPhase.value === "stamping") sealPhase.value = "stamped";
    }, STAMP_PHASE_MS);
}

function onSealTap() {
    if (sealPhase.value !== "idle") return;
    triggerStamp("user");
}

// ===== 新手漫游引导（一次性） =====
const COMPLETE_GUIDE_KEY = "neihao_guide_daily_complete_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const completeGuideVisible = ref(false);
const completeGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".done-unlocks",
        optional: true,
        text: "解锁的新奖励会列在这里：7 天专属释放主题、14 天混题模式、30 天大师勋章。",
    },
    {
        target: ".done-retry",
        text: "「再来一题」会去生活场景再测一次，不是每日一题；回首页点下面的「返回首页」。",
    },
]);

onMounted(() => {
    // 自动兜底盖章：3s 内没点印章也自己盖好（不震不响）；引导盖在上面也照跑
    if (!reduceMotion && sealPhase.value === "idle") {
        autoSealTimer = setTimeout(() => {
            autoSealTimer = null;
            triggerStamp("auto");
        }, AUTO_SEAL_MS);
    }
    nextTick(() => {
        if (hasSeenGuide(COMPLETE_GUIDE_KEY)) return;
        completeGuideVisible.value = true;
    });
});

onBeforeUnmount(() => {
    clearSealTimers();
    sealParticles.value = [];
});
</script>

<style scoped>
.done-host {
    flex: 1;
    width: 100%;
    display: flex;
    flex-direction: column;
}
.done-screen {
    position: relative;
    flex: 1;
    width: 100%;
    padding: 72rpx 34rpx 190rpx;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    z-index: 2;
}

/* 大标题 + swoosh */
.done-title-wrap {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 6rpx 0 6rpx;
}
.done-title {
    font-size: 92rpx;
    font-weight: 900;
    color: #24201f;
    letter-spacing: 4rpx;
    line-height: 1.15;
    transform: rotate(-4deg);
}
.done-swoosh {
    width: 480rpx;
    height: 20rpx;
    margin-top: 4rpx;
    background: #ffd34e;
    border-radius: 999rpx;
    transform: rotate(-4deg);
    box-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.12);
}

/* 舞台：彩纸 + 仓鼠 + 气泡 */
.done-stage {
    position: relative;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 30rpx;
}
.done-hamster {
    position: relative;
    z-index: 2;
    width: 630rpx;
    display: block;
}
.done-bubble {
    position: relative;
    z-index: 3;
    width: 100%;
    margin-top: -20rpx;
    padding: 32rpx 24rpx;
    background: #fffdf7;
    border: 4rpx solid #24201f;
    border-radius: 32rpx;
    box-shadow: 6rpx 6rpx 0 rgba(36, 32, 31, 0.14);
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
}
.done-bubble-line {
    font-size: 34rpx;
    font-weight: 800;
    color: #24201f;
    line-height: 1.5;
    letter-spacing: 1rpx;
}

/* 彩纸 / 星星 / 射线 */
.done-confetti {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
}
.cf {
    position: absolute;
    border-radius: 4rpx;
}
.cf-1 {
    left: 28rpx;
    top: 48rpx;
    width: 34rpx;
    height: 34rpx;
    background: #ff9b7a;
    transform: rotate(24deg);
}
.cf-2 {
    left: 12rpx;
    top: 130rpx;
    width: 26rpx;
    height: 40rpx;
    background: #ffd34e;
    transform: rotate(-28deg);
}
.cf-3 {
    left: 44rpx;
    top: 236rpx;
    width: 30rpx;
    height: 30rpx;
    background: #b9a8f5;
    transform: rotate(18deg);
}
.cf-4 {
    left: 84rpx;
    top: 340rpx;
    width: 26rpx;
    height: 26rpx;
    background: #8fdcc8;
    transform: rotate(38deg);
}
.cf-5 {
    right: 36rpx;
    top: 86rpx;
    width: 30rpx;
    height: 30rpx;
    background: #8fdcc8;
    transform: rotate(-16deg);
}
.cf-6 {
    right: 16rpx;
    top: 200rpx;
    width: 28rpx;
    height: 34rpx;
    background: #ffb8c8;
    transform: rotate(30deg);
}
.cf-7 {
    right: 46rpx;
    top: 320rpx;
    width: 30rpx;
    height: 30rpx;
    background: #7ea8f0;
    transform: rotate(20deg);
}
.cf-8 {
    left: 86rpx;
    top: 28rpx;
    width: 24rpx;
    height: 24rpx;
    background: #ff6659;
    transform: rotate(45deg);
}
.done-ray {
    position: absolute;
    width: 18rpx;
    height: 52rpx;
    background: #ffd34e;
    border-radius: 8rpx;
    border: 2rpx solid rgba(36, 32, 31, 0.16);
}
.done-ray--l1 {
    left: 96rpx;
    top: 16rpx;
    transform: rotate(-32deg);
}
.done-ray--l2 {
    left: 48rpx;
    top: 74rpx;
    transform: rotate(-62deg);
    height: 40rpx;
}
.done-ray--r1 {
    right: 78rpx;
    top: 12rpx;
    transform: rotate(28deg);
}
.done-ray--r2 {
    right: 34rpx;
    top: 66rpx;
    transform: rotate(58deg);
    height: 40rpx;
}
.done-star {
    position: absolute;
    color: #ffd34e;
    line-height: 1;
}
.done-star--1 {
    right: 70rpx;
    top: 262rpx;
    font-size: 34rpx;
}
.done-star--2 {
    left: 52rpx;
    top: 190rpx;
    font-size: 26rpx;
}

/* 按钮 */
.done-retry {
    margin-top: 70rpx;
    width: 76%;
    height: 102rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14rpx;
    background: #ffd34e;
    border: 4rpx solid #24201f;
    border-radius: 999rpx;
    box-shadow: 6rpx 6rpx 0 #24201f;
    box-sizing: border-box;
}
.done-retry--pressed {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201f;
    background: #ffca28;
}
.done-play {
    font-size: 28rpx;
    color: #24201f;
    line-height: 1;
}
.done-retry-text {
    font-size: 36rpx;
    font-weight: 900;
    color: #24201f;
    letter-spacing: 2rpx;
}
.done-home {
    margin-top: 28rpx;
    width: 64%;
    height: 84rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    background: #fffdf7;
    border: 3rpx solid rgba(36, 32, 31, 0.42);
    border-radius: 999rpx;
    box-shadow: 0 6rpx 0 rgba(36, 32, 31, 0.1);
    box-sizing: border-box;
}
.done-home--pressed {
    transform: translate(2rpx, 3rpx);
    box-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.1);
}
.done-home-icon {
    font-size: 26rpx;
    line-height: 1;
}
.done-home-text {
    font-size: 28rpx;
    font-weight: 800;
    color: #24201f;
    letter-spacing: 1rpx;
}

/* 解锁奖励小字（非首屏骨架） */
.done-unlocks {
    margin-top: 22rpx;
    max-width: 86%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    padding: 10rpx 22rpx;
    background: rgba(255, 253, 247, 0.82);
    border: 2rpx dashed rgba(36, 32, 31, 0.28);
    border-radius: 22rpx;
    box-sizing: border-box;
}
.done-unlocks-title {
    font-size: 20rpx;
    font-weight: 800;
    color: #8b7f74;
    letter-spacing: 1rpx;
}
.done-unlock-item {
    display: inline-flex;
    align-items: center;
    gap: 4rpx;
}
.done-unlock-icon {
    font-size: 20rpx;
    color: #ff6659;
    font-weight: 900;
}
.done-unlock-icon--img {
    width: 32rpx;
    height: 32rpx;
    display: block;
}
.done-unlock-name {
    font-size: 20rpx;
    font-weight: 700;
    color: #24201f;
}

/* ── 亲手盖章：绝对定位覆盖层，不占文档流（层透传触摸，只有印章本体可点） ── */
.seal-layer {
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
}
.seal-stamp {
    position: absolute;
    right: 10rpx;
    top: 24rpx;
    width: 172rpx;
    height: 172rpx;
    box-sizing: border-box;
    border-radius: 50%;
    border: 6rpx solid #FF6659;
    background: rgba(255, 253, 247, 0.94);
    box-shadow:
        inset 0 0 0 4rpx #FFFDF7,
        inset 0 0 0 6rpx rgba(255, 102, 89, 0.55),
        4rpx 6rpx 0 rgba(36, 32, 31, 0.16);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2rpx;
    transform-origin: center center;
    pointer-events: auto;
}
.seal-stamp::after {
    content: "";
    position: absolute;
    inset: -6rpx;
    border-radius: 50%;
    border: 4rpx solid #FF6659;
    opacity: 0;
    pointer-events: none;
}
.seal-stamp-main {
    font-size: 34rpx;
    font-weight: 900;
    color: #FF6659;
    letter-spacing: 2rpx;
    line-height: 1.15;
}
.seal-stamp-sub {
    font-size: 20rpx;
    font-weight: 800;
    color: #24201F;
    letter-spacing: 1rpx;
    line-height: 1.1;
}
.seal-stamp--idle {
    transform: translateY(-14rpx) rotate(-8deg) scale(1.04);
    opacity: 0.55;
    animation: sealHover 2.2s ease-in-out infinite;
}
@keyframes sealHover {
    0%,
    100% {
        opacity: 0.55;
        transform: translateY(-14rpx) rotate(-8deg) scale(1.04);
    }
    50% {
        opacity: 0.72;
        transform: translateY(-20rpx) rotate(-8deg) scale(1.04);
    }
}
.seal-stamp--stamping,
.seal-stamp--stamped {
    transform: rotate(-8deg) scale(1);
    opacity: 1;
}
.seal-stamp--stamping {
    animation: sealPress 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes sealPress {
    0% {
        opacity: 0.55;
        transform: translateY(-14rpx) rotate(-8deg) scale(1.04);
    }
    30% {
        opacity: 1;
        transform: translateY(4rpx) rotate(-8deg) scale(1.16);
    }
    45% {
        opacity: 1;
        transform: translateY(6rpx) rotate(-8deg) scale(0.86, 0.8);
    }
    70% {
        opacity: 1;
        transform: translateY(0) rotate(-8deg) scale(1.06, 1.04);
    }
    100% {
        opacity: 1;
        transform: translateY(0) rotate(-8deg) scale(1);
    }
}
.seal-stamp--stamping::after,
.seal-stamp--stamped::after {
    animation: sealInkSpread 0.55s ease-out both;
}
@keyframes sealInkSpread {
    0% {
        opacity: 0.75;
        transform: scale(0.92);
    }
    100% {
        opacity: 0;
        transform: scale(1.38);
    }
}
/* 盖章彩纸粒子：一次性，围绕印章散开（只动 transform/opacity） */
.seal-particles {
    position: absolute;
    right: 10rpx;
    top: 24rpx;
    width: 172rpx;
    height: 172rpx;
    z-index: 5;
    pointer-events: none;
}
.seal-p {
    position: absolute;
    left: 50%;
    top: 50%;
    line-height: 1;
    font-weight: 900;
    opacity: 0;
    animation: sealBurst 1.05s cubic-bezier(0.16, 0.84, 0.44, 1) both;
}
@keyframes sealBurst {
    0% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(0, 0) scale(0.3) rotate(0deg);
    }
    26% {
        opacity: 1;
        transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(1.15) rotate(var(--rot));
    }
    100% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(var(--ex), var(--ey)) scale(0.65) rotate(var(--rot));
    }
}

/* 右下角像素机器人 + !! */
.done-robot {
    position: absolute;
    right: 16rpx;
    bottom: 34rpx;
    width: 156rpx;
    height: 132rpx;
    transform: rotate(-6deg);
    z-index: 3;
}
.done-marks {
    position: absolute;
    right: 150rpx;
    bottom: 132rpx;
    width: 58rpx;
    height: 62rpx;
    transform: rotate(-8deg);
    z-index: 3;
}

.animate-fade {
    animation: doneFadeIn 0.35s ease forwards;
}
@keyframes doneFadeIn {
    from {
        opacity: 0;
        transform: translateY(16rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@media (prefers-reduced-motion: reduce) {
    .seal-stamp--idle,
    .seal-stamp--stamping,
    .seal-stamp--stamping::after,
    .seal-stamp--stamped::after,
    .seal-p {
        animation: none !important;
    }
    .seal-particles {
        display: none;
    }
}
</style>
