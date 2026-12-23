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
            >
                <view class="wr-bar-slot">
                    <view
                        v-if="d.score !== null"
                        class="wr-bar"
                        :style="{ height: barHeight(d.score) + 'rpx' }"
                    ></view>
                </view>
                <text class="wr-day">{{ WEEKDAYS[d.weekday] }}</text>
                <text class="wr-score">{{ d.score === null ? (d.isFuture ? '待' : '·') : d.score }}</text>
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
import { computed, getCurrentInstance, nextTick, onMounted, ref } from "vue";
import { getWeeklyReport } from "@/composables/use-weekly-report";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

const report = computed(() => getWeeklyReport());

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
</style>
