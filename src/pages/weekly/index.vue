<template>
    <view class="wk-page">
        <!-- 顶部栏 -->
        <view class="cp-top-bar">
            <text class="cp-back" @click="goBack">← 返回</text>
            <text class="cp-title">内耗周报</text>
            <text class="cp-streak" v-if="streak > 1">已连续 {{ streak }} 天</text>
        </view>

        <!-- 未解锁态 -->
        <view v-if="!unlocked" class="wk-lock">
            <text class="wk-lock-icon">🔒</text>
            <text class="wk-lock-title">周报尚未解锁</text>
            <text class="wk-lock-desc">累计打卡满 7 天解锁（当前 {{ totalChecked }}/7）</text>
        </view>

        <!-- 已解锁 -->
        <template v-else>
            <WeeklyReport />
            <view v-if="!hasData" class="wk-lock">
                <text class="wk-lock-icon">🗓</text>
                <text class="wk-lock-title">本周还没有打卡记录</text>
                <text class="wk-lock-desc">回首页答一道今天的题，明天就能攒数据</text>
            </view>
        </template>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { onShareAppMessage } from "@dcloudio/uni-app";
import WeeklyReport from "@/components/weekly-report.vue";
import { getStreak } from "@/composables/use-question-generator";
import { getWeeklyReport, getCollectedDaysCount } from "@/composables/use-weekly-report";

const streak = ref(getStreak());
const totalChecked = ref(0);
const unlocked = computed(() => totalChecked.value >= 7);
const hasData = computed(() => !!getWeeklyReport());

onMounted(() => {
    totalChecked.value = getCollectedDaysCount();
});

const goBack = () => {
    uni.navigateBack({
        fail: () => uni.reLaunch({ url: "/pages/home/index" }),
    });
};

onShareAppMessage(() => ({
    title: "坚持记录一周后，我的内耗周报长这样",
    path: "/pages/home/index",
}));
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
.wk-page {
    padding: 32rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

/* 顶部 */
.cp-top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 40rpx;
}
.cp-back {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
}
.cp-back:active {
    color: #1a1a1a;
}
.cp-title {
    font-size: 28rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
}
.cp-streak {
    font-size: 20rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 1rpx;
}

/* 锁定/空态 */
.wk-lock {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12rpx;
    padding: 100rpx 40rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    background: #fff;
}
.wk-lock-icon {
    font-size: 64rpx;
}
.wk-lock-title {
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #1a1a1a;
}
.wk-lock-desc {
    font-size: 22rpx;
    color: #999;
    letter-spacing: 1rpx;
}
</style>
