<template>
    <view class="wk-page">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
        <TopNavBar
            title="内耗周报"
            :tag="streak > 1 ? `已连续 ${streak} 天` : ''"
            variant="cream"
            @back="goBack"
        />

        <view class="wk-body">
            <!-- 未解锁态 -->
            <view v-if="!unlocked" class="wk-lock">
                <image class="wk-lock-icon wk-lock-icon--img" src="/static/home-art/icon_lock.png" mode="aspectFit" />
                <text class="wk-lock-title">周报尚未解锁</text>
                <text class="wk-lock-desc">累计打卡满 7 天解锁（当前 {{ totalChecked }}/7）</text>
            </view>

            <!-- 已解锁 -->
            <template v-else>
                <WeeklyReport />
                <view v-if="!hasData" class="wk-lock">
                    <image
                        class="wk-lock-icon wk-lock-icon--img"
                        src="/static/home-art/icon_calendar.png"
                        mode="aspectFit"
                    />
                    <text class="wk-lock-title">本周还没有打卡记录</text>
                    <text class="wk-lock-desc">回首页答一道今天的题，明天就能攒数据</text>
                </view>
            </template>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { onShareAppMessage } from "@dcloudio/uni-app";
import TopNavBar from "@/components/top-nav-bar.vue";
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
    if (getCurrentPages().length <= 1) {
        uni.reLaunch({ url: "/pages/home/index" });
        return;
    }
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
    background-color: #FFF6EA;
}
</style>

<style scoped>
.wk-page {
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
.wk-body {
    position: relative;
    z-index: 1;
    padding: 24rpx 48rpx 80rpx;
}

/* 锁定/空态 */
.wk-lock {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12rpx;
    padding: 100rpx 40rpx;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    background: #FFFDF8;
}
.wk-lock-icon {
    font-size: 64rpx;
}
.wk-lock-icon--img {
    width: 76rpx;
    height: 76rpx;
    display: block;
}
.wk-lock-title {
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #24201F;
}
.wk-lock-desc {
    font-size: 22rpx;
    color: #6F645C;
    letter-spacing: 1rpx;
}
</style>
