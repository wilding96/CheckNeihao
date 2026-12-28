<template>
    <view class="sm-card" :class="{ 'sm-card-done': !milestone, 'sm-card-embedded': embedded }">
        <template v-if="milestone">
            <!-- 折叠态：单行 -->
            <view class="sm-head" @click="toggle">
                <image class="sm-icon sm-icon--img" :src="milestone.icon" mode="aspectFit" />
                <view class="sm-main">
                    <text class="sm-strong">连续 {{ streak }} 天</text>
                    <text class="sm-sep">·</text>
                    <text class="sm-rest">再 {{ remaining }} 天解锁「{{ milestone.name }}」</text>
                </view>
                <text class="sm-caret" :class="{ 'is-open': open }">▾</text>
            </view>
            <!-- 展开态：进度条 + 详情 -->
            <view v-if="open" class="sm-detail">
                <view class="sm-track">
                    <view class="sm-fill" :style="{ width: percent + '%' }"></view>
                </view>
                <view class="sm-foot">
                    <text class="sm-foot-progress">{{ streak }}/{{ milestone.unlockedAt }} 天</text>
                    <text class="sm-foot-desc">{{ milestone.description }}</text>
                </view>
            </view>
        </template>
        <template v-else>
            <image class="sm-done-icon sm-done-icon--img" src="/static/home-art/unlock-master.png" mode="aspectFit" />
            <text class="sm-done-text">全部里程碑已解锁 · 内耗大师</text>
        </template>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useUnlocks } from "@/composables/use-unlocks";

const props = defineProps<{ streak: number; embedded?: boolean }>();

const { nextMilestone, refresh } = useUnlocks();

// streak 变化时刷新解锁状态（打卡返回首页后保持最新）
watch(() => props.streak, () => refresh());

const open = ref(false);
const toggle = () => { open.value = !open.value; };

const milestone = computed(() => nextMilestone.value);
const target = computed(() => milestone.value?.unlockedAt ?? 0);
const remaining = computed(() => Math.max(0, target.value - props.streak));
const percent = computed(() => {
    if (!milestone.value) return 100;
    if (target.value <= 0) return 0;
    return Math.min(100, Math.round((props.streak / target.value) * 100));
});
</script>

<style scoped>
.sm-card {
    background: #FFFDF8;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    box-shadow: 4rpx 4rpx 0 #24201F;
    padding: 20rpx 24rpx;
    margin-bottom: 16rpx;
}
.sm-head {
    display: flex;
    align-items: center;
    gap: 12rpx;
}
.sm-head:active { opacity: 0.7; }
.sm-icon {
    font-size: 28rpx;
    flex-shrink: 0;
}
.sm-icon--img {
    width: 36rpx;
    height: 36rpx;
    display: block;
    flex-shrink: 0;
}
.sm-main {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: baseline;
    gap: 6rpx;
    font-size: 22rpx;
}
.sm-strong {
    font-weight: 900;
    color: #24201F;
    white-space: nowrap;
}
.sm-sep {
    color: #9A8E82;
}
.sm-rest {
    font-weight: 700;
    color: #FF6659;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    min-width: 0;
}
.sm-caret {
    font-size: 22rpx;
    color: #9A8E82;
    flex-shrink: 0;
    transition: transform 0.25s ease;
}
.sm-caret.is-open {
    transform: rotate(180deg);
}
.sm-detail {
    margin-top: 16rpx;
    padding-top: 16rpx;
    border-top: 1rpx dashed rgba(36, 32, 31, 0.12);
    animation: smOpen 0.25s ease;
}
.sm-track {
    height: 12rpx;
    background: #F3E3C8;
    border: 1rpx solid #24201F;
    border-radius: 999rpx;
    overflow: hidden;
}
.sm-fill {
    height: 100%;
    background: #FF6659;
    transition: width 0.4s ease;
}
.sm-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 8rpx;
    gap: 12rpx;
}
.sm-foot-progress {
    font-size: 20rpx;
    font-weight: 700;
    color: #6F645C;
    flex-shrink: 0;
}
.sm-foot-desc {
    font-size: 20rpx;
    color: #8B7F74;
    text-align: right;
    line-height: 1.4;
}
.sm-card-done {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
}
.sm-done-icon {
    font-size: 30rpx;
}
.sm-done-icon--img {
    width: 36rpx;
    height: 36rpx;
    display: block;
    flex-shrink: 0;
}
.sm-done-text {
    font-size: 22rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 2rpx;
}
.sm-card-embedded {
    border: none;
    box-shadow: none;
    padding: 16rpx 0 0;
    margin: 16rpx 0 0;
    border-top: 1rpx dashed rgba(36, 32, 31, 0.12);
    transform: skewX(6deg);
}
@keyframes smOpen {
    from { opacity: 0; transform: translateY(-8rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>