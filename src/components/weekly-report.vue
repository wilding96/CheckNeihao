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
    </view>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { getWeeklyReport } from "@/composables/use-weekly-report";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

const report = computed(() => getWeeklyReport());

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
   本周内耗报告（赛博印刷风）
   ======================================== */
.wr-card {
    background: #fff;
    border: 3rpx solid #1a1a1a;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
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
    color: #1a1a1a;
}
.wr-range {
    font-size: 20rpx;
    color: #999;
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
        #cc4b37 0, #cc4b37 6rpx,
        #e06050 6rpx, #e06050 12rpx
    );
    border: 2rpx solid #1a1a1a;
}
.wr-day {
    font-size: 20rpx;
    color: #999;
}
.wr-col-today .wr-day {
    color: #cc4b37;
    font-weight: 900;
}
.wr-col-future {
    opacity: 0.35;
}
.wr-score {
    font-size: 18rpx;
    color: #666;
    font-family: "Courier New", Menlo, monospace;
}

/* 统计 */
.wr-stats {
    display: flex;
    justify-content: space-around;
    border-top: 2rpx dashed #ddd;
    padding-top: 20rpx;
}
.wr-stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
}
.wr-stat-num {
    font-size: 40rpx;
    font-weight: 900;
    color: #1a1a1a;
}
.wr-stat-label {
    font-size: 18rpx;
    color: #999;
    letter-spacing: 1rpx;
}

/* 总结 */
.wr-summary {
    font-size: 22rpx;
    line-height: 1.8;
    color: #666;
    background: rgba(204, 75, 55, 0.04);
    border-left: 6rpx solid #cc4b37;
    padding: 12rpx 16rpx;
}
</style>
