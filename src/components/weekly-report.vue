<template>
    <view class="wr-card" v-if="report">
        <!-- 头部 -->
        <view class="wr-head">
            <text class="wr-title">本周内耗报告</text>
            <text class="wr-range">{{ rangeLabel }}</text>
        </view>

        <!-- 7 天柱状图 -->
        <view class="wr-chart">
            <view
                v-for="d in report.days"
                :key="d.weekday"
                class="wr-col"
                :class="{ 'wr-col-today': d.isToday, 'wr-col-future': d.isFuture }"
                :style="{ '--wr-i': d.weekday }"
            >
                <view class="wr-bar-slot">
                    <view
                        v-if="d.score !== null"
                        class="wr-bar"
                        :style="{ height: barHeight(d.score) + 'rpx' }"
                    ></view>
                    <text
                        v-if="isWorstDay(d)"
                        class="wr-crown"
                        :style="{ bottom: barHeight(d.score ?? 0) + 'rpx' }"
                        aria-hidden="true"
                    >👑</text>
                </view>
                <text class="wr-day">{{ WEEKDAYS[d.weekday] }}</text>
                <text class="wr-score">{{ scoreText(d) }}</text>
            </view>
        </view>

        <!-- 统计 -->
        <view class="wr-stats">
            <view class="wr-stat">
                <text class="wr-stat-num">{{ report.avgScore }}</text>
                <text class="wr-stat-label">本周平均</text>
            </view>
            <view v-if="report.worstDay" class="wr-stat">
                <text class="wr-stat-num">{{ report.worstDay.score }}</text>
                <text class="wr-stat-label">最内耗 · {{ report.worstDay.sceneShort }}</text>
            </view>
            <view v-if="report.bestDay" class="wr-stat">
                <text class="wr-stat-num">{{ report.bestDay.score }}</text>
                <text class="wr-stat-label">最松弛</text>
            </view>
        </view>

        <!-- 总结 -->
        <text class="wr-summary">{{ report.summary }}</text>

        <!-- 新手漫游引导（一次性；仅 report 有数据时渲染/弹） -->
        <GuideTour
            v-model:visible="weeklyGuideVisible"
            :steps="weeklyGuideSteps"
            storage-key="neihao_guide_weekly_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="weeklyGuideVisible = false"
            @skip="weeklyGuideVisible = false"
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
    reactive,
    ref,
} from "vue";
import { getWeeklyReport, type WeeklyDay } from "@/composables/use-weekly-report";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

const report = computed(() => getWeeklyReport());

// ===== 内耗心电图：柱子生长 / 今日脉冲 / 峰值皇冠 / 柱顶分数滚动 =====
const SCORE_STAGGER_MS = 70;
const SCORE_DURATION_MS = 420;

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
// 柱顶数字：仅非 null 的打卡日有值；同步初始化，避免首帧闪终值
const shownScores = reactive<Record<number, number>>({});
if (report.value) {
    for (const d of report.value.days) {
        if (d.score !== null) {
            shownScores[d.weekday] = reduceMotion ? d.score : 0;
        }
    }
}

let scoreTimer: ReturnType<typeof setInterval> | null = null;
let scoreUnmounted = false;

/** 柱顶分数文本：未打卡保持「待 / ·」；打卡日显示滚动中的整数 */
function scoreText(d: WeeklyDay): string | number {
    if (d.score === null) return d.isFuture ? "待" : "·";
    const shown = shownScores[d.weekday];
    return typeof shown === "number" ? shown : d.score;
}

/** 峰值皇冠：本周最高分（最内耗）那一天；并列只命中 report.worstDay；全 0 分周不戴 */
function isWorstDay(d: WeeklyDay): boolean {
    const r = report.value;
    if (!r || !r.worstDay) return false;
    return (
        d.weekday === r.worstDay.weekday &&
        d.score !== null &&
        d.score > 0
    );
}

function startScoreCountUp() {
    if (scoreTimer !== null) {
        clearInterval(scoreTimer);
        scoreTimer = null;
    }
    if (scoreUnmounted) return;
    const r = report.value;
    if (!r) return;
    const entries = r.days.filter((d) => d.score !== null);
    if (!entries.length) return;
    if (reduceMotion) {
        for (const d of entries) shownScores[d.weekday] = d.score as number;
        return;
    }
    const start = Date.now();
    scoreTimer = setInterval(() => {
        if (scoreUnmounted) {
            if (scoreTimer !== null) {
                clearInterval(scoreTimer);
                scoreTimer = null;
            }
            return;
        }
        const elapsed = Date.now() - start;
        let allDone = true;
        for (const d of entries) {
            const target = d.score as number;
            const t = Math.min(
                Math.max((elapsed - d.weekday * SCORE_STAGGER_MS) / SCORE_DURATION_MS, 0),
                1,
            );
            if (t < 1) allDone = false;
            const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
            const next = Math.round(target * eased);
            if (shownScores[d.weekday] !== next) {
                shownScores[d.weekday] = next;
            }
        }
        if (allDone) {
            for (const d of entries) shownScores[d.weekday] = d.score as number;
            if (scoreTimer !== null) {
                clearInterval(scoreTimer);
                scoreTimer = null;
            }
        }
    }, 30);
}

onBeforeUnmount(() => {
    scoreUnmounted = true;
    if (scoreTimer !== null) {
        clearInterval(scoreTimer);
        scoreTimer = null;
    }
});

// ===== 新手漫游引导（一次性；未解锁/本周无数据不弹不写） =====
const WEEKLY_GUIDE_KEY = "neihao_guide_weekly_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const weeklyGuideVisible = ref(false);
const weeklyGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".wr-chart",
        text: "这是本周每天的内耗分：柱子越高，那天越内耗；没打卡的日子显示「待」。",
    },
    {
        target: ".wr-stats",
        text: "这里汇总本周平均分、最内耗的场景和最松弛的一天。",
    },
    {
        target: ".wr-summary",
        text: "最后是一句本周总结，看完就去睡个好觉吧。",
    },
]);

onMounted(() => {
    startScoreCountUp();
    nextTick(() => {
        if (!report.value) return;
        if (hasSeenGuide(WEEKLY_GUIDE_KEY)) return;
        weeklyGuideVisible.value = true;
    });
});

const rangeLabel = computed(() => {
    if (!report.value) return "";
    const s = report.value.weekStart;
    const e = report.value.weekEnd;
    return `${s.getMonth() + 1}月${s.getDate()}日 - ${e.getMonth() + 1}月${e.getDate()}日`;
});

/** 分数 0-30 → 柱高（0 分保留短桩） */
function barHeight(score: number): number {
    if (score <= 0) return 8;
    return Math.min(120, 12 + Math.round(score * 3.4));
}
</script>

<style scoped>
/* ========================================
   本周内耗报告（奶油贴纸风）
   ======================================== */
.wr-card {
    background: #FFFDF8;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    padding: 32rpx 32rpx 28rpx;
    margin-top: 32rpx;
    display: flex;
    flex-direction: column;
    gap: 24rpx;
}

/* 头部 */
.wr-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
}
.wr-title {
    font-size: 28rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #24201F;
}
.wr-range {
    font-size: 20rpx;
    color: #8B7F74;
    letter-spacing: 1rpx;
}

/* 7 天柱状图 */
.wr-chart {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding: 0 4rpx;
}
.wr-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6rpx;
    flex: 1;
}
.wr-bar-slot {
    position: relative;
    height: 130rpx;
    display: flex;
    align-items: flex-end;
}
.wr-bar {
    width: 28rpx;
    background: repeating-linear-gradient(
        -45deg,
        #FF6659 0, #FF6659 6rpx,
        #FF857B 6rpx, #FF857B 12rpx
    );
    border: 2rpx solid #24201F;
    border-radius: 8rpx 8rpx 0 0;
    transform-origin: bottom center;
    animation: wrBarGrow 0.52s cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: calc(var(--wr-i) * 70ms);
}
@keyframes wrBarGrow {
    from {
        transform: scaleY(0);
    }
    to {
        transform: scaleY(1);
    }
}
/* 今日柱：生长结束后开始轻脉冲（只动 transform） */
.wr-col-today .wr-bar {
    animation:
        wrBarGrow 0.52s cubic-bezier(0.22, 1, 0.36, 1) both,
        wrTodayPulse 1.8s ease-in-out infinite;
    animation-delay:
        calc(var(--wr-i) * 70ms),
        calc(var(--wr-i) * 70ms + 520ms);
}
@keyframes wrTodayPulse {
    0%,
    100% {
        transform: scaleY(1) scaleX(1);
    }
    50% {
        transform: scaleY(1.03) scaleX(1.08);
    }
}
/* 峰值皇冠（本周最内耗那一天） */
.wr-crown {
    position: absolute;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 22rpx;
    line-height: 1;
    pointer-events: none;
    transform-origin: center bottom;
    animation: wrCrownPop 0.28s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    animation-delay: calc(var(--wr-i) * 70ms + 520ms);
}
@keyframes wrCrownPop {
    0% {
        opacity: 0;
        transform: translateY(8rpx) scale(0.4);
    }
    60% {
        opacity: 1;
        transform: translateY(-4rpx) scale(1.15);
    }
    100% {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
}
.wr-day {
    font-size: 20rpx;
    color: #8B7F74;
}
.wr-col-today .wr-day {
    color: #FF6659;
    font-weight: 900;
}
.wr-col-future {
    opacity: 0.35;
}
.wr-score {
    font-size: 18rpx;
    color: #6F645C;
    font-family: "Courier New", Menlo, monospace;
}

/* 统计 */
.wr-stats {
    display: flex;
    justify-content: space-around;
    border-top: 2rpx dashed rgba(36, 32, 31, 0.12);
    padding-top: 20rpx;
}
.wr-stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
    background: #FFF9F0;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    box-shadow: 4rpx 4rpx 0 #24201F;
    padding: 12rpx 16rpx;
}
.wr-stat-num {
    font-size: 40rpx;
    font-weight: 900;
    color: #24201F;
}
.wr-stat-label {
    font-size: 18rpx;
    color: #6F645C;
    letter-spacing: 1rpx;
}

/* 总结 */
.wr-summary {
    font-size: 22rpx;
    line-height: 1.8;
    color: #24201F;
    background: #FFF6EA;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    padding: 12rpx 16rpx;
}

@media (prefers-reduced-motion: reduce) {
    .wr-bar,
    .wr-crown {
        animation: none !important;
    }
}
</style>
