<template>
    <view class="reward-overlay" @click="$emit('close')">
        <view class="reward-card" @click.stop>
            <!-- 顶部装饰条 -->
            <view class="reward-ribbon"></view>

            <!-- 印章（盖章入场动效） -->
            <view class="reward-seal">
                <text class="reward-seal-text">打卡</text>
                <text class="reward-seal-text">成功</text>
            </view>

            <!-- 连续天数 -->
            <view class="reward-streak-hero">
                <text class="reward-streak-num">{{ streak }}</text>
                <text class="reward-streak-unit">天</text>
            </view>
            <text class="reward-streak-label">精神内耗已连续打卡</text>
            <text class="reward-date">{{ dateLabel }}</text>

            <!-- 本次新解锁 -->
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
                        <text class="reward-unlock-chip-new">NEW</text>
                    </view>
                </view>
                <!-- 解锁彩纸 -->
                <view class="reward-burst">
                    <text
                        v-for="(c, ci) in burstChars"
                        :key="ci"
                        class="reward-burst-p"
                        :style="{ '--i': ci }"
                    >{{ c }}</text>
                </view>
            </view>

            <!-- 奖励路线图（全部里程碑） -->
            <view v-if="milestones.length" class="reward-roadmap">
                <view class="reward-divider"></view>
                <text class="reward-section-label">奖励路线图</text>
                <view class="reward-roadmap-track">
                    <view class="reward-roadmap-line"></view>
                    <view
                        v-for="m in milestones"
                        :key="m.key"
                        class="reward-roadmap-node"
                        :class="{ 'is-unlocked': m.unlocked }"
                    >
                        <view class="reward-node-dot">
                            <text class="reward-node-icon">{{ m.unlocked ? m.icon : '🔒' }}</text>
                        </view>
                        <text class="reward-node-name">{{ m.name }}</text>
                        <text class="reward-node-day">{{ m.unlockedAt }} 天</text>
                    </view>
                </view>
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
    milestones: { key: string; name: string; icon: string; unlockedAt: number; unlocked: boolean }[];
}>();

defineEmits<{
    (e: "close"): void;
}>();

const burstChars = ["✨", "🎉", "🎊", "🌟", "💥", "🎀"];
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
    padding: 60rpx 36rpx 40rpx;
    width: 100%;
    max-width: 560rpx;
    max-height: 88vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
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
/* 印章：盖章入场 */
.reward-seal {
    margin-top: 8rpx;
    width: 108rpx;
    height: 108rpx;
    border: 4rpx solid #cc4b37;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    background: rgba(204, 75, 55, 0.05);
    box-shadow: inset 0 0 0 4rpx rgba(204, 75, 55, 0.08);
    margin-bottom: 24rpx;
    animation: sealStamp 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) 0.15s backwards;
}
@keyframes sealStamp {
    0% { opacity: 0; transform: scale(3) rotate(-30deg); }
    60% { opacity: 1; transform: scale(0.9) rotate(-6deg); }
    80% { transform: scale(1.06) rotate(-9deg); }
    100% { opacity: 1; transform: scale(1) rotate(-8deg); }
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
    letter-spacing: 5rpx;
    margin-top: 6rpx;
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
.reward-section-label {
    font-size: 20rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 3rpx;
    margin-bottom: 14rpx;
}
/* 本次新解锁 */
.reward-unlock-section {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
}
.reward-unlock-list {
    display: flex;
    flex-direction: column;
    gap: 12rpx;
    width: 100%;
}
.reward-unlock-chip {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    padding: 18rpx 24rpx;
    border: 2rpx solid #cc4b37;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
    animation: unlockPop 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) backwards;
}
@keyframes unlockPop {
    from { opacity: 0; transform: translateY(12rpx) scale(0.9); }
    to { opacity: 1; transform: translateY(0) scale(1); }
}
.reward-unlock-chip-icon {
    font-size: 30rpx;
}
.reward-unlock-chip-name {
    font-size: 26rpx;
    font-weight: 700;
    color: #1a1a1a;
    letter-spacing: 2rpx;
}
.reward-unlock-chip-new {
    font-size: 16rpx;
    font-weight: 900;
    color: #fff;
    background: #cc4b37;
    padding: 2rpx 10rpx;
    letter-spacing: 1rpx;
    transform: rotate(-3deg);
}
/* 解锁彩纸 */
.reward-burst {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
}
.reward-burst-p {
    position: absolute;
    left: calc(20% + var(--i) * 10%);
    top: calc(55% + (var(--i) % 3) * 12%);
    font-size: 32rpx;
    opacity: 0;
    animation: burstPop 1s ease-out forwards;
    animation-delay: calc(var(--i) * 0.07s);
}
@keyframes burstPop {
    0% { opacity: 0; transform: scale(0) translateY(0); }
    30% { opacity: 1; transform: scale(1.4) translateY(-24rpx); }
    100% { opacity: 0; transform: scale(0.7) translateY(-90rpx); }
}
/* 奖励路线图 */
.reward-roadmap {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
}
.reward-roadmap-track {
    position: relative;
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding: 6rpx 0 4rpx;
}
.reward-roadmap-line {
    position: absolute;
    left: 14%;
    right: 14%;
    top: 34rpx;
    height: 3rpx;
    background: #ddd;
}
.reward-roadmap-node {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6rpx;
    position: relative;
    z-index: 1;
}
.reward-node-dot {
    width: 68rpx;
    height: 68rpx;
    border-radius: 50%;
    border: 3rpx solid #ccc;
    background: #f9f8f6;
    display: flex;
    align-items: center;
    justify-content: center;
}
.reward-roadmap-node.is-unlocked .reward-node-dot {
    border-color: #cc4b37;
    background: rgba(204, 75, 55, 0.08);
}
.reward-node-icon {
    font-size: 28rpx;
    line-height: 1;
}
.reward-node-name {
    font-size: 20rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 1rpx;
}
.reward-roadmap-node.is-unlocked .reward-node-name {
    color: #1a1a1a;
}
.reward-node-day {
    font-size: 16rpx;
    color: #bbb;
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
