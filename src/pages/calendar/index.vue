<template>
    <view class="cp-page">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
        <TopNavBar
            title="打卡日历"
            :tag="streak > 1 ? `已连续 ${streak} 天` : ''"
            variant="cream"
            @back="goBack"
        />

        <view class="cp-body">
            <!-- 日历（独立组件，含月切换与过往详情） -->
            <StreakMilestone :streak="streak" />

            <CheckinCalendar />
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { onShareAppMessage } from "@dcloudio/uni-app";
import TopNavBar from "@/components/top-nav-bar.vue";
import CheckinCalendar from "@/components/checkin-calendar.vue";
import StreakMilestone from "@/components/streak-milestone.vue";
import { getStreak } from "@/composables/use-question-generator";

const streak = ref(getStreak());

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
    title: "我在给情绪打卡，你也来看看今天是什么在消耗你",
    path: "/pages/home/index",
}));
</script>

<style>
page {
    background-color: #FFF6EA;
}
</style>

<style scoped>
.cp-page {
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
.cp-body {
    position: relative;
    z-index: 1;
    padding: 24rpx 48rpx 80rpx;
}
</style>
