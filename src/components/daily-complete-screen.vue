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
import { computed, getCurrentInstance, nextTick, onMounted, ref } from "vue";
import {
    HAPPY_MASCOT_SRC,
    ROBOT_SRC,
    HERO_MARKS_SRC,
} from "@/data/home-art";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

defineProps<{
    unlocks: { name: string; icon: string }[];
}>();

defineEmits<{
    (e: "retry"): void;
    (e: "home"): void;
}>();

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
    nextTick(() => {
        if (hasSeenGuide(COMPLETE_GUIDE_KEY)) return;
        completeGuideVisible.value = true;
    });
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
</style>
