<template>
    <view class="form-page">
        <view class="form-head">
            <text class="form-kicker">IMPULSE CHECK-IN / 01</text>
            <text class="form-title">这个冲动，</text>
            <text class="form-title form-title-muted">现在就要兑现吗？</text>
            <text class="form-sub">写清楚一点，朋友才知道怎么帮你看看。</text>
        </view>

        <view class="form-card">
            <view class="field">
                <view class="field-head">
                    <text class="field-label">想买什么</text>
                    <text class="field-count">{{ count(productName) }}/40</text>
                </view>
                <input
                    v-model="productName"
                    class="field-input"
                    maxlength="40"
                    placeholder="例如：杨枝甘露"
                />
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">多少钱</text>
                    <text class="field-unit">人民币</text>
                </view>
                <view class="price-row">
                    <text class="price-symbol">¥</text>
                    <input
                        v-model="price"
                        class="field-input price-input"
                        type="digit"
                        maxlength="9"
                        placeholder="15.00"
                    />
                </view>
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">为什么现在想买</text>
                    <text class="field-count">{{ count(reason) }}/120</text>
                </view>
                <textarea
                    v-model="reason"
                    class="field-textarea"
                    maxlength="120"
                    auto-height
                    placeholder="别只写“想要”，说说真实理由"
                />
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">有没有替代方案</text>
                    <text class="field-count">{{ count(alternative) }}/80</text>
                </view>
                <textarea
                    v-model="alternative"
                    class="field-textarea"
                    maxlength="80"
                    auto-height
                    placeholder="例如：回家泡茶、用已有的旧款"
                />
            </view>
        </view>

        <view class="privacy-note">
            <text>不要填写手机号、地址、订单号等敏感信息。</text>
            <text>分享标题不会展示你填写的商品和理由。</text>
        </view>

        <view
            class="submit-button"
            :class="{ 'submit-button-disabled': submitting }"
            @click="submit"
        >
            <text>{{ submitting ? "正在放进去……" : "放进观察舱" }}</text>
            <text class="submit-arrow">→</text>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { onShareAppMessage } from "@dcloudio/uni-app";
import {
    createSpendRequest,
    makeClientRequestId,
} from "@/utils/spend-cloud";

const productName = ref("");
const price = ref("");
const reason = ref("");
const alternative = ref("");
const submitting = ref(false);
const clientRequestId = makeClientRequestId();

function count(value: string) {
    return Array.from(value.trim()).length;
}

function toast(message: string) {
    uni.showToast({ title: message, icon: "none" });
}

function validate(): string {
    const productLength = count(productName.value);
    const reasonLength = count(reason.value);
    if (productLength < 2 || productLength > 40) return "商品名称需为 2～40 个字符";
    if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(price.value.trim())) {
        return "价格需为 0.01～99999.99 元";
    }
    if (Number(price.value) <= 0 || Number(price.value) > 99999.99) {
        return "价格需为 0.01～99999.99 元";
    }
    if (reasonLength < 5 || reasonLength > 120) return "购买理由需为 5～120 个字符";
    if (count(alternative.value) > 80) return "替代方案不能超过 80 个字符";
    return "";
}

async function submit() {
    if (submitting.value) return;
    const validationMessage = validate();
    if (validationMessage) {
        toast(validationMessage);
        return;
    }

    submitting.value = true;
    try {
        const result = await createSpendRequest({
            productName: productName.value,
            price: price.value,
            reason: reason.value,
            alternative: alternative.value,
            clientRequestId,
        });
        const tokenPart = result.shareToken
            ? `&token=${encodeURIComponent(result.shareToken)}`
            : "";
        uni.redirectTo({
            url: `/pages/spend-detail/index?requestId=${encodeURIComponent(
                result.request.id,
            )}${tokenPart}`,
        });
    } catch (error) {
        toast(error instanceof Error ? error.message : "提交失败，请重试");
    } finally {
        submitting.value = false;
    }
}

onShareAppMessage(() => ({
    title: "想买但拿不准？来冲动观察舱，让朋友投个票",
    path: "/pages/spend/index",
}));
</script>

<style>
page {
    background: #f9f8f6;
}
</style>

<style scoped>
.form-page {
    min-height: 100vh;
    padding: 40rpx 48rpx 72rpx;
    background: #f9f8f6;
    color: #1a1a1a;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.form-head {
    padding: 18rpx 0 36rpx;
    border-top: 4rpx solid #1a1a1a;
}

.form-kicker {
    display: block;
    color: #777;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 3rpx;
}

.form-title {
    display: block;
    margin-top: 8rpx;
    font-size: 56rpx;
    font-weight: 900;
    line-height: 1.15;
}

.form-title-muted {
    color: #b8b5af;
}

.form-sub {
    display: block;
    margin-top: 18rpx;
    color: #777;
    font-size: 22rpx;
}

.form-card {
    padding: 8rpx 30rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 5rpx 5rpx 0 #1a1a1a;
}

.field {
    padding: 28rpx 0;
    border-bottom: 1rpx dashed #c9c6c0;
}

.field:last-child {
    border-bottom: 0;
}

.field-head,
.price-row {
    display: flex;
    align-items: center;
}

.field-head {
    justify-content: space-between;
    gap: 20rpx;
}

.field-label {
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
}

.field-count,
.field-unit {
    color: #999;
    font-size: 18rpx;
}

.field-input,
.field-textarea {
    width: 100%;
    margin-top: 18rpx;
    color: #1a1a1a;
    font-size: 28rpx;
}

.field-input {
    height: 48rpx;
}

.field-textarea {
    min-height: 96rpx;
    line-height: 1.6;
}

.price-symbol {
    margin-top: 18rpx;
    margin-right: 12rpx;
    color: #cc4b37;
    font-size: 34rpx;
    font-weight: 900;
}

.price-input {
    flex: 1;
    font-size: 36rpx;
    font-weight: 900;
}

.privacy-note {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    margin-top: 24rpx;
    padding: 20rpx 22rpx;
    border-left: 6rpx solid #cc4b37;
    background: #f2eee9;
    color: #777;
    font-size: 19rpx;
    line-height: 1.6;
}

.submit-button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 34rpx;
    padding: 28rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 5rpx 5rpx 0 #cc4b37;
    font-size: 28rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}

.submit-button:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}

.submit-button-disabled {
    opacity: 0.55;
    pointer-events: none;
}

.submit-arrow {
    color: #ff8a70;
    font-size: 34rpx;
}
</style>
