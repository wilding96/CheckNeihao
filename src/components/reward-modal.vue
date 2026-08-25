<template>
    <view class="reward-overlay" @click="$emit('close')">
        <view class="reward-card" @click.stop>
            <!-- 顶部装饰角标 -->
            <view class="reward-ribbon"></view>
            <view class="reward-ribbon-shadow"></view>

            <!-- 印章 -->
            <view class="reward-seal">
                <text class="reward-seal-text">打卡</text>
                <text class="reward-seal-text">成功</text>
            </view>

            <!-- 连续天数大数字 -->
            <view class="reward-streak-hero">
                <text class="reward-streak-num">{{ streak }}</text>
                <text class="reward-streak-unit">天</text>
            </view>
            <text class="reward-streak-label">精神内耗已连续打卡</text>

            <!-- 日期标注 -->
            <text class="reward-date">{{ dateLabel }}</text>

            <!-- 解锁奖励 -->
            <view v-if="unlockItems.length > 0" class="reward-unlock-section">
                <view class="reward-divider"></view>
                <text class="reward-section-label">✦ 解锁新奖励</text>
                <view class="reward-unlock-list">
                    <view
                        v-for="(item, ri) in unlockItems"
                        :key="ri"
                        class="reward-unlock-chip"
                    >
                        <text class="reward-unlock-chip-icon">{{ item.icon }}</text>
                        <text class="reward-unlock-chip-name">{{ item.name }}</text>
                    </view>
                </view>
            </view>

            <!-- 下一里程碑 -->
            <view v-if="nextMile" class="reward-milestone">
                <view class="reward-divider"></view>
                <view class="reward-mile-track">
                    <view class="reward-mile-fill" :style="{ width: nextMile.percent + '%' }"></view>
                </view>
                <text class="reward-mile-label">
                    再打卡 <text class="reward-mile-num">{{ nextMile.remaining }}</text> 天解锁「{{ nextMile.name }}」
                </text>
            </view>

            <!-- 装饰光点 -->
            <view class="reward-dots">
                <view v-for="(_, di) in 6" :key="di" class="reward-dot" :style="{ '--i': di }"></view>
            </view>

            <view class="reward-btn" @click="$emit('close')">知道了</view>
        </view>
    </view>
</template>

<script setup lang="ts">
defineProps<{
    streak: number;
    dateLabel: string;
    unlockItems: { name: string; icon: string }[];
    nextMile: { name: string; remaining: number; percent: number } | null;
}>();

defineEmits<{
    (e: "close"): void;
}>();
</script>

<style scoped>
/* ===== 打卡奖励弹窗（home / daily 共用） ===== */
.reward-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 48rpx;
    animation: rewardFadeIn 0.35s ease;
}
@keyframes rewardFadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
.reward-card {
    position: relative;
    background: #f9f8f6;
    border: 3rpx solid #1a1a1a;
    box-shadow: 6rpx 6rpx 0 rgba(204, 75, 55, 0.85);
    padding: 60rpx 40rpx 44rpx;
    width: 100%;
    max-width: 560rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: hidden;
}
/* 顶部装饰条 */
.reward-ribbon {
    position: absolute;
    top: 0;
    left: -20rpx;
    right: -20rpx;
    height: 10rpx;
    background: repeating-linear-gradient(
        90deg,
        #1a1a1a 0,
        #1a1a1a 16rpx,
        #cc4b37 16rpx,
        #cc4b37 24rpx,
        #f9f8f6 24rpx,
        #f9f8f6 32rpx
    );
}
.reward-ribbon-shadow {
    position: absolute;
    top: 10rpx;
    left: 0;
    right: 0;
    height: 1rpx;
    background: rgba(0, 0, 0, 0.06);
}
/* 印章 */
.reward-seal {
    margin-top: 8rpx;
    width: 104rpx;
    height: 104rpx;
    border: 4rpx solid #cc4b37;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    transform: rotate(-8deg);
    background: rgba(204, 75, 55, 0.04);
    box-shadow: inset 0 0 0 4rpx rgba(204, 75, 55, 0.08);
    margin-bottom: 24rpx;
}
.reward-seal-text {
    font-size: 26rpx;
    font-weight: 900;
    color: #cc4b37;
    letter-spacing: 4rpx;
    line-height: 1.3;
}
/* 连续天数 */
.reward-streak-hero {
    display: flex;
    align-items: baseline;
    gap: 8rpx;
}
.reward-streak-num {
    font-size: 100rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1;
    letter-spacing: -4rpx;
}
.reward-streak-unit {
    font-size: 36rpx;
    font-weight: 700;
    color: #666;
}
.reward-streak-label {
    font-size: 22rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 6rpx;
    margin-top: 4rpx;
}
.reward-date {
    font-size: 20rpx;
    color: #999;
    margin-top: 6rpx;
    letter-spacing: 1rpx;
}
/* 分割线 */
.reward-divider {
    width: 80rpx;
    height: 2rpx;
    background: #ddd;
    margin: 24rpx 0 20rpx;
}
/* 解锁奖励区域 */
.reward-unlock-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
}
.reward-section-label {
    font-size: 20rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 3rpx;
    margin-bottom: 14rpx;
}
.reward-unlock-list {
    display: flex;
    flex-direction: column;
    gap: 10rpx;
    width: 100%;
}
.reward-unlock-chip {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    padding: 16rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}
.reward-unlock-chip-icon {
    font-size: 28rpx;
}
.reward-unlock-chip-name {
    font-size: 26rpx;
    font-weight: 700;
    color: #1a1a1a;
    letter-spacing: 2rpx;
}
/* 下一里程碑 */
.reward-milestone {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
}
.reward-mile-track {
    width: 75%;
    height: 8rpx;
    background: #e8e6e2;
    border-radius: 4rpx;
    overflow: hidden;
    margin-bottom: 12rpx;
}
.reward-mile-fill {
    height: 100%;
    background: #1a1a1a;
    border-radius: 4rpx;
    transition: width 0.8s ease;
}
.reward-mile-label {
    font-size: 20rpx;
    color: #999;
    letter-spacing: 1rpx;
    text-align: center;
    line-height: 1.6;
}
.reward-mile-num {
    font-weight: 900;
    color: #cc4b37;
}
/* 装饰光点 */
.reward-dots {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
}
.reward-dot {
    position: absolute;
    width: 6rpx;
    height: 6rpx;
    background: #cc4b37;
    border-radius: 50%;
    opacity: 0;
    animation: rewardDotFloat 3s ease-in-out infinite;
    animation-delay: calc(var(--i) * 0.5s);
    left: calc(15% + var(--i) * 14%);
    top: calc(20% + var(--i) * 10%);
}
@keyframes rewardDotFloat {
    0%, 100% { opacity: 0; transform: translateY(0); }
    20% { opacity: 0.5; }
    50% { opacity: 0.15; transform: translateY(-20rpx); }
    80% { opacity: 0.3; }
}
/* 按钮 */
.reward-btn {
    margin-top: 32rpx;
    border: 2rpx solid #1a1a1a;
    padding: 20rpx 64rpx;
    font-size: 24rpx;
    font-weight: 700;
    letter-spacing: 4rpx;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
    transition: transform 0.1s, box-shadow 0.1s;
}
.reward-btn:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
</style>
