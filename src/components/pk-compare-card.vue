<template>
    <view class="pk-compare">
        <view class="pk-c-head">
            <text class="pk-c-eyebrow">⚡ 好友战书 · 结果出炉</text>
            <text v-if="sceneName" class="pk-c-scene">{{ sceneName }}</text>
        </view>

        <view class="pk-c-duel">
            <view class="pk-c-side pk-c-me">
                <text class="pk-c-who">你</text>
                <text class="pk-c-score">{{ myScore }}%</text>
                <view class="pk-c-bar">
                    <view class="pk-c-fill" :style="{ width: myScore + '%' }"></view>
                </view>
                <text class="pk-c-tag">内耗值</text>
            </view>

            <view class="pk-c-vs">VS</view>

            <view class="pk-c-side pk-c-ta">
                <text class="pk-c-who">TA</text>
                <text class="pk-c-score">{{ theirScore }}%</text>
                <view class="pk-c-bar">
                    <view
                        class="pk-c-fill pk-c-fill-ta"
                        :style="{ width: theirScore + '%' }"
                    ></view>
                </view>
                <text class="pk-c-tag">内耗值</text>
            </view>
        </view>

        <text class="pk-c-verdict">{{ verdict }}</text>
        <text class="pk-c-foot">不服？把你的结果分享回去，再战一局</text>
    </view>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
    /** 当前用户（被挑战方）内耗值 0-100 */
    myScore: number;
    /** 挑战方内耗值 0-100 */
    theirScore: number;
    sceneName?: string;
}>();

const verdict = computed(() => {
    const gap = props.myScore - props.theirScore;
    if (Math.abs(gap) <= 8) return "你俩半斤八两，内耗 CP 锁死，谁也别想先跑。";
    if (gap > 0) return "你比 TA 更内耗——这一局你先崩溃，你赢了（没奖金）。";
    return "TA 比你更内耗。恭喜你，这一局你先下班。";
});
</script>

<style scoped>
.pk-compare {
    display: flex;
    flex-direction: column;
    border: 3rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 6rpx 6rpx 0 #cc4b37;
    padding: 28rpx 32rpx 24rpx;
    margin-bottom: 32rpx;
    animation: pkIn 0.4s ease;
}
@keyframes pkIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}

.pk-c-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;
}
.pk-c-eyebrow {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
    color: #ff8a70;
}
.pk-c-scene {
    font-size: 20rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 1rpx;
}

.pk-c-duel {
    display: flex;
    align-items: stretch;
    gap: 20rpx;
}
.pk-c-side {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
}
.pk-c-who {
    font-size: 22rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #aaa;
}
.pk-c-score {
    font-size: 56rpx;
    font-weight: 900;
    line-height: 1;
    color: #f9f8f6;
    letter-spacing: -2rpx;
}
.pk-c-bar {
    width: 100%;
    height: 8rpx;
    background: #333;
}
.pk-c-fill {
    height: 100%;
    background: #f9f8f6;
    transition: width 0.6s ease;
}
.pk-c-fill-ta {
    background: #cc4b37;
}
.pk-c-tag {
    font-size: 18rpx;
    color: #666;
    letter-spacing: 1rpx;
}
.pk-c-vs {
    font-size: 28rpx;
    font-weight: 900;
    color: #ff8a70;
    align-self: center;
    letter-spacing: 2rpx;
}

.pk-c-verdict {
    margin-top: 24rpx;
    font-size: 26rpx;
    font-weight: 700;
    line-height: 1.6;
    color: #f9f8f6;
    text-align: center;
    border-top: 2rpx solid #333;
    padding-top: 20rpx;
}
.pk-c-foot {
    margin-top: 12rpx;
    font-size: 18rpx;
    color: #777;
    text-align: center;
    letter-spacing: 1rpx;
}
</style>
