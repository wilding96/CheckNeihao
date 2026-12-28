<template>
    <view class="pk-compare" :class="{ 'pk-c-tie': isTie }">
        <view class="pk-c-head">
            <text class="pk-c-eyebrow">⚡ 好友战书 · 结果出炉</text>
            <text v-if="sceneName" class="pk-c-scene">{{ sceneName }}</text>
        </view>

        <view class="pk-c-duel">
            <view class="pk-c-side pk-c-me">
                <text class="pk-c-who">你</text>
                <text class="pk-c-score">{{ displayMy }}%</text>
                <view class="pk-c-bar">
                    <view class="pk-c-fill" :style="{ width: myScore + '%' }"></view>
                </view>
                <text class="pk-c-tag">内耗值</text>
            </view>

            <view class="pk-c-vs">VS</view>

            <view class="pk-c-side pk-c-ta">
                <text class="pk-c-who">TA</text>
                <text class="pk-c-score">{{ displayTheir }}%</text>
                <view class="pk-c-bar">
                    <view
                        class="pk-c-fill pk-c-fill-ta"
                        :style="{ width: theirScore + '%' }"
                    ></view>
                </view>
                <text class="pk-c-tag">内耗值</text>
            </view>
        </view>

        <text class="pk-c-verdict">{{ verdict }}</text>
        <text class="pk-c-foot">不服？把你的结果分享回去，再战一局</text>
    </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps<{
    /** 当前用户（被挑战方）内耗值 0-100 */
    myScore: number;
    /** 挑战方内耗值 0-100 */
    theirScore: number;
    sceneName?: string;
}>();

const verdict = computed(() => {
    const gap = props.myScore - props.theirScore;
    if (Math.abs(gap) <= 8) return "你俩半斤八两，内耗 CP 锁死，谁也别想先跑。";
    if (gap > 0) return "你比 TA 更内耗——这一局你先崩溃，你赢了（没奖金）。";
    return "TA 比你更内耗。恭喜你，这一局你先下班。";
});

// ===== 对比条赛跑：CSS scaleX 跑条 + 分数 count-up（单 timer，~30ms） =====
// 时间常量与样式里的 animation 时长相符：220ms 延迟起跑；平局两边同速 760ms
const RACE_DELAY = 220;
const MY_DURATION = 700;
const THEIR_DURATION = 860;
const TIE_DURATION = 760;

const isTie = computed(
    () => Math.abs(props.myScore - props.theirScore) <= 8,
);

/** 非有限值兜底为 0（宽度 inline 仍保持原值不动） */
const myTarget = Number.isFinite(props.myScore) ? props.myScore : 0;
const theirTarget = Number.isFinite(props.theirScore) ? props.theirScore : 0;
const myDuration = isTie.value ? TIE_DURATION : MY_DURATION;
const theirDuration = isTie.value ? TIE_DURATION : THEIR_DURATION;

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
// 同步初始化：避免首帧闪出终值再归零
const displayMy = ref<number>(reduceMotion ? myTarget : 0);
const displayTheir = ref<number>(reduceMotion ? theirTarget : 0);
let raceTimer: ReturnType<typeof setInterval> | null = null;

function easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
}

function startRaceCountUp() {
    if (raceTimer !== null) {
        clearInterval(raceTimer);
        raceTimer = null;
    }
    if (reduceMotion) {
        displayMy.value = myTarget;
        displayTheir.value = theirTarget;
        return;
    }
    const start = Date.now();
    let myDone = false;
    let theirDone = false;
    raceTimer = setInterval(() => {
        const elapsed = Date.now() - start - RACE_DELAY;
        if (elapsed < 0) return;
        if (!myDone) {
            const t = Math.min(elapsed / myDuration, 1);
            if (t >= 1) {
                displayMy.value = myTarget;
                myDone = true;
            } else {
                const next = Math.round(myTarget * easeOutCubic(t));
                if (displayMy.value !== next) displayMy.value = next;
            }
        }
        if (!theirDone) {
            const t = Math.min(elapsed / theirDuration, 1);
            if (t >= 1) {
                displayTheir.value = theirTarget;
                theirDone = true;
            } else {
                const next = Math.round(theirTarget * easeOutCubic(t));
                if (displayTheir.value !== next) displayTheir.value = next;
            }
        }
        if (myDone && theirDone) {
            if (raceTimer !== null) {
                clearInterval(raceTimer);
                raceTimer = null;
            }
        }
    }, 30);
}

onMounted(() => {
    startRaceCountUp();
});

onBeforeUnmount(() => {
    if (raceTimer !== null) {
        clearInterval(raceTimer);
        raceTimer = null;
    }
});
</script>

<style scoped>
.pk-compare {
    display: flex;
    flex-direction: column;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    background: #FFFDF8;
    color: #24201F;
    box-shadow: 8rpx 8rpx 0 #24201F;
    padding: 28rpx 32rpx 24rpx;
    margin-bottom: 32rpx;
    animation: pkIn 0.4s ease;
}
@keyframes pkIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}

.pk-c-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;
}
.pk-c-eyebrow {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
    color: #FF6659;
}
.pk-c-scene {
    font-size: 20rpx;
    font-weight: 700;
    color: #6F645C;
    letter-spacing: 1rpx;
}

.pk-c-duel {
    display: flex;
    align-items: stretch;
    gap: 20rpx;
}
.pk-c-side {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
}
.pk-c-who {
    font-size: 22rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #6F645C;
}
.pk-c-score {
    font-size: 56rpx;
    font-weight: 900;
    line-height: 1;
    color: #24201F;
    letter-spacing: -2rpx;
}
.pk-c-bar {
    width: 100%;
    height: 12rpx;
    background: #FFD34E;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    overflow: hidden;
    box-sizing: border-box;
}
.pk-c-fill {
    height: 100%;
    background: #24201F;
    transition: width 0.6s ease;
    transform-origin: left center;
    animation: pkFillRace 700ms cubic-bezier(0.22, 1, 0.36, 1) 220ms both;
}
.pk-c-fill-ta {
    background: #FF6659;
    animation-duration: 860ms;
}
/* 平局：两边同速跑完（判词弹入延迟同步提前） */
.pk-c-tie .pk-c-fill,
.pk-c-tie .pk-c-fill-ta {
    animation-duration: 760ms;
}
.pk-c-tie .pk-c-verdict {
    animation-delay: 1000ms;
}
@keyframes pkFillRace {
    from {
        transform: scaleX(0);
    }
    to {
        transform: scaleX(1);
    }
}
.pk-c-tag {
    font-size: 18rpx;
    color: #6F645C;
    letter-spacing: 1rpx;
}
.pk-c-vs {
    font-size: 28rpx;
    font-weight: 900;
    color: #24201F;
    align-self: center;
    letter-spacing: 2rpx;
    background: #FFD34E;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    padding: 4rpx 16rpx;
    box-shadow: 3rpx 3rpx 0 #24201F;
    animation: pkVsImpact 0.42s cubic-bezier(0.34, 1.56, 0.64, 1) 220ms both;
}
@keyframes pkVsImpact {
    0% {
        opacity: 0;
        transform: scale(0) rotate(-14deg);
    }
    55% {
        opacity: 1;
        transform: scale(1.28) rotate(5deg);
    }
    78% {
        transform: scale(0.9) rotate(-2deg);
    }
    100% {
        opacity: 1;
        transform: scale(1) rotate(0deg);
    }
}

.pk-c-verdict {
    margin-top: 24rpx;
    font-size: 26rpx;
    font-weight: 700;
    line-height: 1.6;
    color: #24201F;
    text-align: center;
    border-top: 2rpx solid rgba(36, 32, 31, 0.12);
    padding-top: 20rpx;
    animation: pkVerdictIn 0.34s cubic-bezier(0.34, 1.56, 0.64, 1) 1100ms both;
}
@keyframes pkVerdictIn {
    from {
        opacity: 0;
        transform: translateY(10rpx) scale(0.94);
    }
    to {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
}
.pk-c-foot {
    margin-top: 12rpx;
    font-size: 18rpx;
    color: #6F645C;
    text-align: center;
    letter-spacing: 1rpx;
}

@media (prefers-reduced-motion: reduce) {
    .pk-compare,
    .pk-c-fill,
    .pk-c-vs,
    .pk-c-verdict {
        animation: none !important;
    }
}
</style>
