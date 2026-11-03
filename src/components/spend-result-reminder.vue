<template>
    <view class="reminder-card">
        <view class="reminder-copy">
            <text class="reminder-title">不想一直回来查看？</text>
            <text class="reminder-sub">结果出来后，微信提醒你一次。</text>
        </view>
        <view
            class="reminder-action"
            :class="{ enabled: enabled, loading }"
            @click="enableResultReminder"
        >
            {{ enabled ? "已开启提醒" : loading ? "正在开启…" : "有结果时提醒我" }}
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { registerSpendResultSubscription } from "@/utils/spend-cloud";
import {
    requestSpendResultReminder,
    type SubscribeResult,
} from "@/utils/subscribe-message";

const props = defineProps<{
    requestId: string;
}>();

const enabled = ref(false);
const loading = ref(false);

function resultMessage(result: SubscribeResult) {
    if (result === "rejected") return "已取消，想开随时再点";
    if (result === "unsupported") return "当前微信版本暂不支持订阅消息";
    if (result === "disabled") return "结果提醒暂不可用";
    return "有结果时会提醒你";
}

async function enableResultReminder() {
    if (enabled.value || loading.value) return;
    loading.value = true;
    try {
        const result = await requestSpendResultReminder();
        if (result === "accepted") {
            await registerSpendResultSubscription(props.requestId);
            enabled.value = true;
        }
        uni.showToast({
            title: resultMessage(result),
            icon: "none",
        });
    } catch (error) {
        uni.showToast({
            title: error instanceof Error ? error.message : "提醒开启失败",
            icon: "none",
        });
    } finally {
        loading.value = false;
    }
}
</script>

<style scoped>
.reminder-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20rpx;
    margin-top: 24rpx;
    padding: 24rpx 26rpx;
    border: 1rpx solid #e4dbd0;
    border-radius: 24rpx;
    background: rgba(255, 253, 249, 0.68);
}

.reminder-copy {
    flex: 1;
    min-width: 0;
}

.reminder-title {
    display: block;
    color: #514941;
    font-size: 21rpx;
    font-weight: 500;
}

.reminder-sub {
    display: block;
    margin-top: 6rpx;
    color: #91877d;
    font-size: 18rpx;
}

.reminder-action {
    flex-shrink: 0;
    padding: 13rpx 18rpx;
    border-radius: 999rpx;
    background: #2c2722;
    color: #fffdf9;
    font-size: 19rpx;
    font-weight: 500;
}

.reminder-action.enabled {
    background: #567563;
}

.reminder-action.loading {
    opacity: 0.65;
}
</style>
