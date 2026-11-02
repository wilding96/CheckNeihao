<template>
    <view class="form-page">
        <view class="page-head">
            <view>
                <text class="page-kicker">NEW ENTRY</text>
                <text class="page-title">写下一件事</text>
            </view>
            <text class="page-mark">01</text>
        </view>

        <view class="form-card">
            <view class="field field-title">
                <view class="field-head">
                    <view class="field-name">
                        <text class="field-index">01</text>
                        <text class="field-label">事项</text>
                    </view>
                    <text class="field-count">{{ count(productName) }}/40</text>
                </view>
                <input
                    v-model="productName"
                    class="field-input title-input"
                    maxlength="40"
                    aria-label="事项"
                />
            </view>

            <view class="field field-reason">
                <view class="field-head">
                    <view class="field-name">
                        <text class="field-index">02</text>
                        <text class="field-label">为什么拿不准</text>
                    </view>
                    <text class="field-count">{{ count(reason) }}/120</text>
                </view>
                <textarea
                    v-model="reason"
                    class="field-textarea reason-textarea"
                    maxlength="120"
                    auto-height
                    aria-label="为什么拿不准"
                />
            </view>

            <view class="fold-row" @click="showExtras = !showExtras">
                <text class="fold-title">补充信息</text>
                <text class="fold-action">
                    {{ showExtras ? "收起" : "可选 +" }}
                </text>
            </view>

            <view v-if="showExtras">
                <view class="field">
                    <view class="field-head">
                        <text class="field-label">预计花费</text>
                        <text class="field-unit">可选</text>
                    </view>
                    <view class="price-row">
                        <text class="price-symbol">¥</text>
                        <input
                            v-model="price"
                            class="field-input price-input"
                            type="digit"
                            maxlength="9"
                            placeholder="不涉及金额可留空"
                        />
                    </view>
                </view>

                <view class="field">
                    <view class="field-head">
                        <text class="field-label">另一个选项</text>
                        <text class="field-count">{{ count(alternative) }}/80</text>
                    </view>
                    <textarea
                        v-model="alternative"
                        class="field-textarea"
                        maxlength="80"
                        auto-height
                        placeholder="可选"
                    />
                </view>

                <view class="field image-section">
                    <view class="field-head">
                        <text class="field-label">图片</text>
                        <text class="image-section-count">{{ images.length }}/3</text>
                    </view>
                    <view class="image-grid">
                        <view
                            v-for="(image, index) in images"
                            :key="image.path"
                            class="image-item"
                            @click="previewPickedImage(index)"
                        >
                            <image :src="image.path" mode="aspectFill" />
                            <view
                                class="image-remove"
                                @click.stop="removePickedImage(index)"
                            >
                                ×
                            </view>
                        </view>
                        <view
                            v-if="images.length < 3"
                            class="image-add"
                            @click="chooseImages"
                        >
                            <text class="image-add-plus">+</text>
                            <text>添加</text>
                        </view>
                    </view>
                    <text class="image-note">
                        {{
                            visibility === "public"
                                ? "图片会随内容展示，请勿包含个人信息"
                                : "图片仅通过邀请链接查看"
                        }}
                    </text>
                </view>
            </view>
        </view>

        <view class="settings">
            <view class="settings-head" @click="showSettings = !showSettings">
                <text class="settings-title">发布设置</text>
                <view class="settings-current">
                    <text>{{ settingsSummary }}</text>
                    <text class="settings-toggle">
                        {{ showSettings ? "−" : "+" }}
                    </text>
                </view>
            </view>

            <view v-if="showSettings" class="settings-body">
                <view class="setting-row">
                    <text class="setting-label">给谁看</text>
                    <view class="segment">
                        <view
                            class="segment-item"
                            :class="{ active: visibility === 'public' }"
                            @click="visibility = 'public'"
                        >
                            大家怎么选
                        </view>
                        <view
                            class="segment-item"
                            :class="{ active: visibility === 'private' }"
                            @click="visibility = 'private'"
                        >
                            仅朋友
                        </view>
                    </view>
                </view>

                <view v-if="visibility === 'public'" class="setting-row">
                    <text class="setting-label">话题</text>
                    <scroll-view class="topic-scroll" scroll-x>
                        <view class="topic-row">
                            <view
                                v-for="category in PUBLIC_CATEGORY_OPTIONS"
                                :key="category.value"
                                class="topic-chip"
                                :class="{ active: publicCategory === category.value }"
                                @click="publicCategory = category.value"
                            >
                                {{ category.label }}
                            </view>
                        </view>
                    </scroll-view>
                </view>

                <view class="setting-row">
                    <text class="setting-label">人数</text>
                    <view class="segment">
                        <view
                            v-for="target in VOTE_TARGET_OPTIONS"
                            :key="target.value"
                            class="segment-item"
                            :class="{ active: minVotes === target.value }"
                            @click="minVotes = target.value"
                        >
                            {{ target.label }}
                        </view>
                    </view>
                </view>

                <text v-if="visibility === 'public'" class="safety-note">
                    内容会进行安全检查，请勿填写个人信息。
                </text>
            </view>
        </view>

        <view
            class="submit-button"
            :class="{ 'submit-button-disabled': submitting }"
            @click="submit"
        >
            <text>
                {{
                    submitting
                        ? uploadLabel || "提交中"
                        : visibility === "public"
                          ? "发布"
                          : "放进观察舱"
                }}
            </text>
            <text class="submit-arrow">→</text>
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onShareAppMessage } from "@dcloudio/uni-app";
import {
    createSpendRequest,
    makeClientRequestId,
    registerSpendResultSubscription,
    type SpendPublicCategory,
    type SpendVisibility,
} from "@/utils/spend-cloud";
import { PUBLIC_CATEGORY_OPTIONS } from "@/utils/spend-format";
import {
    compressSpendImage,
    deleteSpendImages,
    uploadSpendImages,
} from "@/utils/spend-images";
import { requestSpendResultReminder } from "@/utils/subscribe-message";

interface PickedImage {
    path: string;
    size: number;
}

const productName = ref("");
const price = ref("");
const reason = ref("");
const alternative = ref("");
const submitting = ref(false);
const visibility = ref<SpendVisibility>("public");
const publicCategory = ref<SpendPublicCategory>("other");
const minVotes = ref(3);
const images = ref<PickedImage[]>([]);
const showExtras = ref(false);
const showSettings = ref(false);
const uploadLabel = ref("");
const clientRequestId = makeClientRequestId();

const VOTE_TARGET_OPTIONS = [
    { value: 3, label: "3 票", copy: "默认" },
    { value: 10, label: "10 票", copy: "多听一些" },
    { value: 0, label: "不限", copy: "到期看多数" },
] as const;

const settingsSummary = computed(() => {
    const target =
        minVotes.value === 0 ? "不限人数" : `${minVotes.value} 票`;
    if (visibility.value === "private") return `仅朋友 · ${target}`;
    const category =
        PUBLIC_CATEGORY_OPTIONS.find(
            (option) => option.value === publicCategory.value,
        )?.label || "其他";
    return `大家怎么选 · ${category} · ${target}`;
});

function count(value: string) {
    return Array.from(value.trim()).length;
}

function toast(message: string) {
    uni.showToast({ title: message, icon: "none" });
}

function chooseImages() {
    const remaining = 3 - images.value.length;
    if (remaining <= 0) return;
    uni.chooseImage({
        count: remaining,
        sizeType: ["compressed"],
        sourceType: ["album", "camera"],
        success: async (result) => {
            const rawPaths = result.tempFilePaths;
            const paths = (
                Array.isArray(rawPaths) ? rawPaths : [rawPaths]
            ).slice(0, remaining);
            const sizes = (
                result.tempFiles
                    ? Array.isArray(result.tempFiles)
                        ? result.tempFiles
                        : [result.tempFiles]
                    : []
            ) as Array<{ size?: number }>;
            const compressed = await Promise.all(
                paths.map((path, index) =>
                    compressSpendImage(path, Number(sizes[index]?.size || 0)),
                ),
            );
            images.value.push(
                ...compressed.map((path, index) => ({
                    path,
                    size: Number(sizes[index]?.size || 0),
                })),
            );
        },
    });
}

function removePickedImage(index: number) {
    images.value.splice(index, 1);
}

function previewPickedImage(index: number) {
    uni.previewImage({
        current: images.value[index]?.path,
        urls: images.value.map((image) => image.path),
    });
}

function validate(): string {
    const productLength = count(productName.value);
    const reasonLength = count(reason.value);
    if (productLength < 2 || productLength > 40) return "事项名称需为 2～40 个字符";
    if (price.value.trim()) {
        if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(price.value.trim())) {
            return "投入金额需为 0.01～99999.99 元";
        }
        if (Number(price.value) <= 0 || Number(price.value) > 99999.99) {
            return "投入金额需为 0.01～99999.99 元";
        }
    }
    if (reasonLength < 5 || reasonLength > 120) return "理由需为 5～120 个字符";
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
    let uploadedFileIds: string[] = [];
    try {
        let resultSubscriptionAccepted = false;
        try {
            resultSubscriptionAccepted =
                (await requestSpendResultReminder()) === "accepted";
        } catch {
            // 订阅失败不影响发布
        }
        if (images.value.length > 0) {
            uploadLabel.value = `正在上传图片 0/${images.value.length}`;
            uploadedFileIds = await uploadSpendImages(
                clientRequestId,
                images.value.map((image) => image.path),
                (completed, total) => {
                    uploadLabel.value = `正在上传图片 ${completed}/${total}`;
                },
            );
        }
        const selectedPublicCategory =
            PUBLIC_CATEGORY_OPTIONS.find(
                (option) => option.value === publicCategory.value,
            )?.value || "other";
        const result = await createSpendRequest({
            productName: productName.value,
            price: price.value.trim(),
            reason: reason.value,
            alternative: alternative.value,
            clientRequestId,
            visibility: visibility.value,
            publicCategory:
                visibility.value === "public"
                    ? selectedPublicCategory
                    : undefined,
            minVotes: minVotes.value,
            images: uploadedFileIds,
        });
        if (resultSubscriptionAccepted) {
            try {
                await registerSpendResultSubscription(result.request.id);
            } catch {
                // 发布已经成功，订阅登记失败不覆盖结果
            }
        }
        uploadedFileIds = [];
        const tokenPart = result.shareToken
            ? `&token=${encodeURIComponent(result.shareToken)}`
            : "";
        const redirectUrl =
            result.request.visibility === "public"
                ? `/pages/spend-public/index?requestId=${encodeURIComponent(
                      result.request.id,
                  )}`
                : `/pages/spend-detail/index?requestId=${encodeURIComponent(
                      result.request.id,
                  )}${tokenPart}`;
        uni.redirectTo({
            url: redirectUrl,
        });
    } catch (error) {
        if (uploadedFileIds.length > 0) {
            await deleteSpendImages(uploadedFileIds);
        }
        toast(error instanceof Error ? error.message : "提交失败，请重试");
    } finally {
        submitting.value = false;
        uploadLabel.value = "";
    }
}

onShareAppMessage(() => ({
    title: "有件小事拿不准？一起看看不同选择",
    path: "/pages/spend/index",
}));
</script>

<style>
page {
    background: #f4f0e8;
}
</style>

<style scoped>
.form-page {
    min-height: 100vh;
    padding: 24rpx 32rpx 56rpx;
    background: #f4f0e8;
    color: #1a1a1a;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.page-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 18rpx;
    padding: 14rpx 4rpx 18rpx;
    border-top: 4rpx solid #1a1a1a;
}

.page-kicker {
    display: block;
    color: #8b847b;
    font-size: 16rpx;
    font-weight: 800;
    letter-spacing: 3rpx;
}

.page-title {
    display: block;
    margin-top: 4rpx;
    font-size: 38rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    line-height: 1.2;
}

.page-mark {
    color: #cc4b37;
    font-size: 44rpx;
    font-weight: 900;
    line-height: 1;
}

.form-card {
    padding: 4rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 5rpx 5rpx 0 #1a1a1a;
}

.field {
    padding: 26rpx 0;
    border-bottom: 1rpx solid #e6e1da;
}

.field-title {
    margin: 4rpx -28rpx 0;
    padding: 28rpx;
    border-bottom: 0;
    background: #1a1a1a;
    color: #fffaf3;
}

.field-title .field-label {
    font-size: 26rpx;
    color: #fffaf3;
}

.field-title .field-index {
    color: #ff927a;
}

.field-title .field-count {
    color: #918980;
}

.title-input {
    height: 62rpx;
    margin-top: 18rpx;
    padding: 0 0 10rpx;
    border-bottom: 2rpx solid #6d665f;
    color: #fffaf3;
    font-size: 34rpx;
    font-weight: 900;
}

.field-reason {
    margin: 0 -28rpx;
    padding: 26rpx 28rpx 28rpx;
    border-bottom: 0;
    background: #f3ede4;
}

.reason-textarea {
    min-height: 128rpx;
    margin-top: 14rpx;
    padding: 16rpx 18rpx;
    border: 1rpx solid #d8d0c4;
    background: #fffdf9;
    font-size: 26rpx;
    line-height: 1.65;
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

.field-name {
    display: flex;
    align-items: center;
    gap: 12rpx;
}

.field-index {
    color: #cc4b37;
    font-size: 16rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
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
    margin-top: 13rpx;
    color: #1a1a1a;
    font-size: 29rpx;
}

.field-input {
    height: 48rpx;
}

.field-textarea {
    min-height: 104rpx;
    line-height: 1.65;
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

.field.image-section {
    margin-top: 0;
    padding: 24rpx 0;
    border: 0;
    border-bottom: 0;
    background: transparent;
}

.image-section-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.image-section-title {
    font-size: 23rpx;
    font-weight: 900;
}

.image-section-count {
    color: #817a72;
    font-size: 18rpx;
}

.image-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-start;
    margin-top: 16rpx;
}

.image-item,
.image-add {
    position: relative;
    width: 31.5%;
    height: 152rpx;
    margin-bottom: 12rpx;
    margin-right: 12rpx;
    overflow: hidden;
    box-sizing: border-box;
    border: 2rpx solid #1a1a1a;
    background: #f2eee9;
}

.image-item image {
    width: 100%;
    height: 100%;
}

.image-item:nth-child(3n),
.image-add:nth-child(3n) {
    margin-right: 0;
}

.image-remove {
    position: absolute;
    top: 8rpx;
    right: 8rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38rpx;
    height: 38rpx;
    background: rgba(26, 26, 26, 0.82);
    color: #fff;
    font-size: 27rpx;
    line-height: 1;
}

.image-add {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6rpx;
    border-style: dashed;
    color: #817a72;
    font-size: 18rpx;
}

.image-add-plus {
    color: #cc4b37;
    font-size: 44rpx;
    font-weight: 400;
    line-height: 1;
}

.image-note {
    display: block;
    margin-top: 14rpx;
    color: #817a72;
    font-size: 17rpx;
    line-height: 1.5;
}

.fold-row,
.settings-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.fold-row {
    margin: 0 -28rpx;
    padding: 20rpx 28rpx;
    border-top: 1rpx solid #e6e1da;
}

.fold-title,
.settings-title {
    font-size: 21rpx;
    font-weight: 900;
}

.fold-action {
    color: #cc4b37;
    font-size: 18rpx;
    font-weight: 800;
}

.settings {
    margin-top: 20rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}

.settings-head {
    gap: 18rpx;
    padding: 22rpx 24rpx;
}

.settings-current {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    gap: 12rpx;
    min-width: 0;
    color: #6f685f;
    font-size: 18rpx;
}

.settings-current text:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.settings-toggle {
    color: #1a1a1a;
    font-size: 26rpx;
    font-weight: 900;
}

.settings-body {
    padding: 0 24rpx;
    border-top: 1rpx solid #e6e1da;
}

.setting-row {
    display: flex;
    align-items: center;
    gap: 20rpx;
    min-height: 88rpx;
    border-bottom: 1rpx solid #e6e1da;
}

.setting-row:last-child {
    border-bottom: 0;
}

.setting-label {
    flex-shrink: 0;
    width: 88rpx;
    color: #777;
    font-size: 20rpx;
    font-weight: 800;
}

.segment {
    display: flex;
    flex: 1;
    min-width: 0;
    padding: 4rpx;
    background: #ebe5dc;
}

.segment-item {
    flex: 1;
    min-width: 0;
    padding: 12rpx 8rpx;
    color: #746e68;
    font-size: 20rpx;
    font-weight: 800;
    text-align: center;
}

.segment-item.active {
    background: #1a1a1a;
    color: #fff;
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}

.topic-scroll {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
}

.topic-row {
    display: inline-flex;
    gap: 8rpx;
}

.topic-chip {
    padding: 9rpx 16rpx;
    border: 1rpx solid #c8c1b8;
    color: #746e68;
    font-size: 18rpx;
}

.topic-chip.active {
    border-color: #1a1a1a;
    background: #1a1a1a;
    color: #fff;
}

.safety-note {
    display: block;
    margin-top: 18rpx;
    padding-bottom: 20rpx;
    color: #8b847b;
    font-size: 16rpx;
    line-height: 1.55;
}

.submit-button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 20rpx;
    padding: 25rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
}

.submit-button:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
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
