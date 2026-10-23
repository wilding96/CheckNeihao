<template>
    <view class="cp-page">
        <!-- 顶部栏 -->
        <view class="cp-top-bar">
            <text class="cp-back" @click="goBack">← 返回</text>
            <text class="cp-title">打卡日历</text>
            <text class="cp-streak" v-if="streak > 1">已连续 {{ streak }} 天</text>
        </view>

        <!-- 日历（独立组件，含月切换与过往详情） -->
        <StreakMilestone :streak="streak" />

        <CheckinCalendar />
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { onShareAppMessage } from "@dcloudio/uni-app";
import CheckinCalendar from "@/components/checkin-calendar.vue";
import StreakMilestone from "@/components/streak-milestone.vue";
import { getStreak } from "@/composables/use-question-generator";

const streak = ref(getStreak());

const goBack = () => {
    uni.navigateBack({
        fail: () => uni.reLaunch({ url: "/pages/home/index" }),
    });
};

onShareAppMessage(() => ({
    title: "我在给情绪打卡，你也来看看今天是什么在消耗你",
    path: "/pages/home/index",
}));
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
.cp-page {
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
</style>
