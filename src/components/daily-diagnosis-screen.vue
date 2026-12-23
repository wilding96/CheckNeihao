<template>
    <view class="diag-host">
    <view class="diag-screen animate-fade">
        <!-- 顶部深色诊断卡 -->
        <view class="diag-dark">
            <view class="diag-dark-top">
                <view class="diag-pill">
                    <text class="diag-pill-text">今日诊断</text>
                </view>
                <!-- 设计稿外功能占位：释放一下 + 分享（轻量入口，不占骨架） -->
                <view class="diag-tools">
                    <view class="diag-release" hover-class="diag-tool--pressed" @click="$emit('release')">
                        <text>释放一下</text>
                        <text class="diag-release-arrow">›</text>
                    </view>
                    <view class="diag-share" hover-class="diag-tool--pressed" @click="$emit('share')">
                        <text class="diag-share-icon">↗</text>
                    </view>
                </view>
            </view>
            <text class="diag-quote">「{{ insight }}」</text>
            <text v-if="roast && roast !== insight" class="diag-roast">{{ roast }}</text>
            <text class="diag-sign">— 来自内耗实验室</text>
        </view>

        <!-- 奶油白大卡 -->
        <view class="diag-card">
            <!-- 手绘感红色圆印章：按今日分数档换字 -->
            <view class="diag-stamp" :class="'stamp--' + band">
                <view class="diag-stamp-inner">
                    <text class="diag-stamp-line">{{ stampLines[0] }}</text>
                    <text class="diag-stamp-line">{{ stampLines[1] }}</text>
                </view>
            </view>

            <view class="diag-days">
                <text class="diag-days-num">{{ streak }}</text>
                <text class="diag-days-unit">天</text>
            </view>
            <text class="diag-days-desc">
                你持续内耗已达 <text class="diag-days-red">{{ streak }}</text> 天
            </text>
            <text class="diag-date">{{ dateLabel }}</text>

            <view class="diag-level-pill">
                <text class="diag-level-pill-text">内耗等级</text>
            </view>

            <view class="diag-levels">
                <view class="diag-level" :class="{ 'is-today': band === 'high' }">
                    <image class="diag-level-icon" :src="HOME_ICON.flame" mode="aspectFit" />
                    <text class="diag-level-name">极度内耗</text>
                    <text class="diag-level-days">{{ counts.high }}天</text>
                </view>
                <view class="diag-level" :class="{ 'is-today': band === 'mid' }">
                    <image class="diag-level-icon diag-level-icon--bed" :src="HOME_ICON.relax" mode="aspectFit" />
                    <text class="diag-level-name">轻度内耗</text>
                    <text class="diag-level-days">{{ counts.mid }}天</text>
                </view>
                <view class="diag-level" :class="{ 'is-today': band === 'low' }">
                    <image class="diag-level-icon diag-level-icon--rainbow" :src="ICON_RAINBOW_SRC" mode="aspectFit" />
                    <text class="diag-level-name">内耗正常</text>
                    <text class="diag-level-days">{{ counts.low }}天</text>
                </view>
            </view>

            <view class="diag-know" hover-class="diag-know--pressed" @click="$emit('know')">
                <text class="diag-know-text">知道了</text>
                <text class="diag-know-arrow">›</text>
            </view>
        </view>

        <!-- 按钮下方小字（真实业务文案，替代设计稿乱码） -->
        <view class="diag-today-line">
            <view class="diag-line-seg"></view>
            <text class="diag-today-text">今日已打卡 · 连续 {{ streak }} 天</text>
            <view class="diag-line-seg"></view>
        </view>

        <!-- 订阅每日打卡提醒 -->
        <view class="diag-subscribe" hover-class="diag-subscribe--pressed" @click="$emit('subscribe')">
            <text class="diag-bell">🔔</text>
            <text class="diag-subscribe-text">{{ subscribeLabel }}</text>
        </view>
    </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="diagnosisGuideVisible"
            :steps="diagnosisGuideSteps"
            storage-key="neihao_guide_daily_diagnosis_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="diagnosisGuideVisible = false"
            @skip="diagnosisGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onMounted, ref } from "vue";
import { HOME_ICON, ICON_RAINBOW_SRC } from "@/data/home-art";
import type { NeihaoBand, NeihaoLevelCounts } from "@/composables/use-question-generator";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

const props = withDefaults(defineProps<{
    insight: string;
    roast: string;
    band: NeihaoBand;
    streak: number;
    dateLabel: string;
    counts: NeihaoLevelCounts;
    subscribeLabel: string;
    /** 点「知道了」后是否进入挑战完成屏（决定引导文案） */
    willShowComplete?: boolean;
}>(), {
    willShowComplete: true,
});

defineEmits<{
    (e: "know"): void;
    (e: "release"): void;
    (e: "share"): void;
    (e: "subscribe"): void;
}>();

/** 印章两行文案：极度=设计稿原文；轻度/正常同版式换字 */
const stampLines = computed<[string, string]>(() => {
    if (props.band === "high") return ["过于", "内耗!"];
    if (props.band === "mid") return ["轻度", "内耗!"];
    return ["内耗", "正常!"];
});

// ===== 新手漫游引导（一次性） =====
const DIAGNOSIS_GUIDE_KEY = "neihao_guide_daily_diagnosis_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const diagnosisGuideVisible = ref(false);
const diagnosisGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".diag-release",
        text: "不想只看诊断？点这里去「只想释放」捏泡泡、揉狗狗。",
    },
    {
        target: ".diag-know",
        text: props.willShowComplete
            ? "点「知道了」看今天的挑战完成奖励。"
            : "点「知道了」回首页。",
    },
]);

onMounted(() => {
    nextTick(() => {
        if (hasSeenGuide(DIAGNOSIS_GUIDE_KEY)) return;
        diagnosisGuideVisible.value = true;
    });
});
</script>

<style scoped>
.diag-screen {
    padding: 20rpx 28rpx 80rpx;
    box-sizing: border-box;
    position: relative;
    z-index: 2;
}

/* ── 顶部深色诊断卡 ── */
.diag-dark {
    position: relative;
    background: #262120;
    border-radius: 32rpx;
    padding: 28rpx 30rpx 26rpx;
    box-shadow: 6rpx 8rpx 0 rgba(36, 32, 31, 0.16);
    box-sizing: border-box;
}
.diag-dark-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16rpx;
}
.diag-pill {
    display: inline-flex;
    align-items: center;
    padding: 6rpx 22rpx;
    background: #ff7a6e;
    border-radius: 12rpx;
}
.diag-pill-text {
    font-size: 22rpx;
    font-weight: 800;
    color: #2b1512;
    letter-spacing: 2rpx;
}
.diag-tools {
    display: flex;
    align-items: center;
    gap: 10rpx;
}
.diag-release {
    display: inline-flex;
    align-items: center;
    gap: 2rpx;
    padding: 6rpx 16rpx;
    border: 2rpx solid rgba(255, 246, 234, 0.3);
    border-radius: 999rpx;
    color: #ffd34e;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
}
.diag-release-arrow {
    font-size: 26rpx;
    line-height: 1;
}
.diag-share {
    width: 44rpx;
    height: 44rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2rpx solid rgba(255, 246, 234, 0.3);
    border-radius: 50%;
    color: #fff6ea;
}
.diag-share-icon {
    font-size: 24rpx;
    font-weight: 800;
    line-height: 1;
}
.diag-tool--pressed {
    opacity: 0.6;
}
.diag-quote {
    display: block;
    margin-top: 24rpx;
    font-size: 40rpx;
    font-weight: 900;
    line-height: 1.5;
    letter-spacing: 1rpx;
    color: #fffaf2;
}
.diag-roast {
    display: block;
    margin-top: 14rpx;
    font-size: 24rpx;
    font-weight: 500;
    line-height: 1.65;
    color: rgba(255, 246, 234, 0.72);
}
.diag-sign {
    display: block;
    margin-top: 18rpx;
    text-align: right;
    font-size: 22rpx;
    font-weight: 600;
    color: rgba(255, 246, 234, 0.75);
    letter-spacing: 1rpx;
}

/* ── 奶油白大卡 ── */
.diag-card {
    position: relative;
    margin-top: 20rpx;
    background: #fffdf7;
    border: 2rpx solid rgba(36, 32, 31, 0.08);
    border-radius: 36rpx;
    padding: 36rpx 22rpx 32rpx;
    box-shadow: 0 8rpx 0 rgba(234, 215, 183, 0.55);
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
}

/* 手绘感红色圆印章 */
.diag-stamp {
    width: 164rpx;
    height: 164rpx;
    border-radius: 50%;
    border: 6rpx solid #e5503f;
    box-shadow:
        0 0 0 4rpx #fffdf7,
        0 0 0 7rpx rgba(229, 80, 63, 0.42),
        inset 0 0 0 3rpx #fffdf7,
        inset 0 0 0 6rpx rgba(229, 80, 63, 0.55);
    transform: rotate(-12deg);
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    flex-shrink: 0;
}
.diag-stamp-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    transform: rotate(2deg);
}
.diag-stamp-line {
    font-size: 34rpx;
    font-weight: 900;
    line-height: 1.15;
    color: #e5503f;
    letter-spacing: 2rpx;
    white-space: nowrap;
}
.stamp--mid {
    transform: rotate(-8deg);
}
.stamp--low {
    transform: rotate(-10deg);
}

.diag-days {
    display: flex;
    align-items: baseline;
    justify-content: center;
    margin-top: 18rpx;
    line-height: 1;
}
.diag-days-num {
    font-size: 112rpx;
    font-weight: 900;
    color: #24201f;
    line-height: 0.95;
}
.diag-days-unit {
    margin-left: 10rpx;
    font-size: 46rpx;
    font-weight: 800;
    color: #24201f;
}
.diag-days-desc {
    margin-top: 18rpx;
    font-size: 28rpx;
    font-weight: 600;
    color: #4a423c;
    letter-spacing: 1rpx;
}
.diag-days-red {
    color: #ff6659;
    font-weight: 900;
}
.diag-date {
    margin-top: 8rpx;
    font-size: 24rpx;
    font-weight: 500;
    color: #9a8e82;
    letter-spacing: 1rpx;
}

.diag-level-pill {
    margin-top: 26rpx;
    padding: 8rpx 44rpx;
    background: #ffb8c8;
    border-radius: 999rpx;
}
.diag-level-pill-text {
    font-size: 24rpx;
    font-weight: 800;
    color: #24201f;
    letter-spacing: 2rpx;
}

.diag-levels {
    width: 100%;
    display: flex;
    gap: 12rpx;
    margin-top: 20rpx;
}
.diag-level {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20rpx 6rpx 16rpx;
    background: #fff8ec;
    border: 2rpx solid rgba(36, 32, 31, 0.14);
    border-radius: 20rpx;
    box-sizing: border-box;
    transition:
        background-color 0.2s ease,
        box-shadow 0.2s ease;
}
.diag-level.is-today {
    background: #fff1c2;
    border: 3rpx solid #24201f;
    box-shadow: 4rpx 4rpx 0 #ffd34e;
}
.diag-level-icon {
    width: 60rpx;
    height: 60rpx;
}
.diag-level-icon--bed {
    width: 70rpx;
    height: 60rpx;
}
.diag-level-icon--rainbow {
    width: 74rpx;
    height: 56rpx;
}
.diag-level-name {
    margin-top: 8rpx;
    font-size: 24rpx;
    font-weight: 800;
    color: #24201f;
    white-space: nowrap;
}
.diag-level-days {
    margin-top: 2rpx;
    font-size: 22rpx;
    font-weight: 500;
    color: #9a8e82;
}

/* 黑底黄边白字胶囊按钮：知道了 › */
.diag-know {
    margin-top: 32rpx;
    width: 76%;
    height: 88rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    background: #24201f;
    border: 4rpx solid #ffd34e;
    border-radius: 999rpx;
    box-shadow:
        0 8rpx 0 rgba(36, 32, 31, 0.22),
        inset 0 -4rpx 0 rgba(255, 211, 78, 0.28);
    box-sizing: border-box;
}
.diag-know--pressed {
    transform: translate(2rpx, 4rpx);
    box-shadow:
        0 4rpx 0 rgba(36, 32, 31, 0.22),
        inset 0 -4rpx 0 rgba(255, 211, 78, 0.28);
}
.diag-know-text {
    font-size: 32rpx;
    font-weight: 900;
    color: #fff6ea;
    letter-spacing: 2rpx;
}
.diag-know-arrow {
    font-size: 40rpx;
    font-weight: 900;
    color: #ffd34e;
    line-height: 1;
}

/* 今日已打卡 · 连续 N 天 */
.diag-today-line {
    margin: 26rpx 0 18rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
}
.diag-line-seg {
    width: 34rpx;
    height: 4rpx;
    background: #ff6659;
    border-radius: 999rpx;
}
.diag-today-text {
    font-size: 22rpx;
    font-weight: 700;
    color: #ff6659;
    letter-spacing: 1rpx;
}

/* 白色胶囊：订阅每日打卡提醒 */
.diag-subscribe {
    margin: 0 auto;
    width: 64%;
    height: 78rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    background: #fffdf8;
    border: 3rpx solid rgba(36, 32, 31, 0.18);
    border-radius: 999rpx;
    box-shadow: 0 6rpx 0 rgba(36, 32, 31, 0.08);
    box-sizing: border-box;
}
.diag-subscribe--pressed {
    transform: translate(2rpx, 3rpx);
    box-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.08);
}
.diag-bell {
    font-size: 26rpx;
    line-height: 1;
}
.diag-subscribe-text {
    font-size: 26rpx;
    font-weight: 700;
    color: #24201f;
    letter-spacing: 1rpx;
}

.animate-fade {
    animation: diagFadeIn 0.35s ease forwards;
}
@keyframes diagFadeIn {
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
