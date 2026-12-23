<template>
    <view class="cp-page">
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
    background-image: linear-gradient(180deg, #FFEEC6 0%, rgba(255, 238, 198, 0) 380rpx);
    min-height: 100vh;
    color: #24201F;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}
.cp-body {
    padding: 24rpx 48rpx 80rpx;
}
</style>
