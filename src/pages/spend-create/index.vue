<template>
    <view class="form-page">
        <view class="form-head">
            <text class="form-kicker">IMPULSE CHECK-IN / 01</text>
            <text class="form-title">这件事，</text>
            <text class="form-title form-title-muted">现在就要决定吗？</text>
            <text class="form-sub">写清楚一点，大家才知道怎么帮你看看。</text>
        </view>

        <view class="form-card">
            <view class="field">
                <view class="field-head">
                    <text class="field-label">想做什么</text>
                    <text class="field-count">{{ count(productName) }}/40</text>
                </view>
                <input
                    v-model="productName"
                    class="field-input"
                    maxlength="40"
                    placeholder="例如：要不要换工作"
                />
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">需要投入多少（可选）</text>
                    <text class="field-unit">元 · 可留空</text>
                </view>
                <view class="price-row">
                    <text class="price-symbol">¥</text>
                    <input
                        v-model="price"
                        class="field-input price-input"
                        type="digit"
                        maxlength="9"
                        placeholder="没有金钱投入可以不填"
                    />
                </view>
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">为什么现在想做</text>
                    <text class="field-count">{{ count(reason) }}/120</text>
                </view>
                <textarea
                    v-model="reason"
                    class="field-textarea"
                    maxlength="120"
                    auto-height
                    placeholder="别只写“想”，说说真实理由"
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

        <view class="image-section">
            <view class="image-section-head">
                <text class="image-section-title">图片（可选）</text>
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
                    <text>添加图片</text>
                </view>
            </view>
            <text class="image-note">
                支持相册或拍照，最多 3 张；公开图片会与文字一起审核。
            </text>
        </view>

        <view class="visibility-section">
            <text class="visibility-title">发到哪里</text>
            <view class="visibility-options">
                <view
                    class="visibility-option"
                    :class="{ active: visibility === 'public' }"
                    @click="visibility = 'public'"
                >
                    <text class="visibility-name">发到听劝大厅</text>
                    <text class="visibility-copy">匿名展示，所有人可投票</text>
                </view>
                <view
                    class="visibility-option"
                    :class="{ active: visibility === 'private' }"
                    @click="visibility = 'private'"
                >
                    <text class="visibility-name">只叫朋友</text>
                    <text class="visibility-copy">通过链接邀请熟人投票</text>
                </view>
            </view>

            <view v-if="visibility === 'public'" class="category-section">
                <text class="category-title">选一个分类</text>
                <view class="category-list">
                    <view
                        v-for="category in PUBLIC_CATEGORY_OPTIONS"
                        :key="category.value"
                        class="category-chip"
                        :class="{ active: publicCategory === category.value }"
                        @click="publicCategory = category.value"
                    >
                        {{ category.label }}
                    </view>
                </view>
            </view>

            <view class="vote-target-section">
                <text class="category-title">需要几票</text>
                <view class="vote-target-list">
                    <view
                        v-for="target in VOTE_TARGET_OPTIONS"
                        :key="target.value"
                        class="vote-target"
                        :class="{ active: minVotes === target.value }"
                        @click="minVotes = target.value"
                    >
                        <text class="vote-target-name">{{ target.label }}</text>
                        <text class="vote-target-copy">{{ target.copy }}</text>
                    </view>
                </view>
            </view>
        </view>

        <view
            v-if="visibility === 'public'"
            class="agreement-card"
            @click="agreementAccepted = !agreementAccepted"
        >
            <view
                class="agreement-check"
                :class="{ active: agreementAccepted }"
            >
                ✓
            </view>
            <view class="agreement-copy">
                <text class="agreement-title">我已了解公开规则</text>
                <text class="agreement-desc">
                    公开发布后所有人可见，图片可能被转发；投票结果仅供娱乐。
                </text>
            </view>
        </view>

        <view class="privacy-note">
            <text>不要填写手机号、地址、订单号等敏感信息。</text>
            <text v-if="visibility === 'public'">
                公开发布后内容会展示在听劝大厅，昵称与头像使用匿名代号。
            </text>
            <text v-else>分享标题不会展示你填写的事项和理由。</text>
        </view>

        <view
            class="submit-button"
            :class="{
                'submit-button-disabled':
                    submitting ||
                    (visibility === 'public' && !agreementAccepted),
            }"
            @click="submit"
        >
            <text>
                {{
                    submitting
                        ? uploadLabel || "正在放进去……"
                        : visibility === "public"
                          ? "放进听劝大厅"
                          : "放进观察舱"
                }}
            </text>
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
    type SpendPublicCategory,
    type SpendVisibility,
} from "@/utils/spend-cloud";
import { PUBLIC_CATEGORY_OPTIONS } from "@/utils/spend-format";
import {
    compressSpendImage,
    deleteSpendImages,
    uploadSpendImages,
} from "@/utils/spend-images";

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
const uploadLabel = ref("");
const agreementAccepted = ref(false);
const clientRequestId = makeClientRequestId();

const VOTE_TARGET_OPTIONS = [
    { value: 3, label: "3 票", copy: "默认" },
    { value: 10, label: "10 票", copy: "多听一些" },
    { value: 0, label: "不限", copy: "到期看多数" },
] as const;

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
    if (visibility.value === "public" && !agreementAccepted.value) {
        return "请先确认公开规则";
    }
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
            agreementAccepted:
                visibility.value === "public"
                    ? agreementAccepted.value
                    : undefined,
        });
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
    title: "有件事拿不准？来听劝大厅，让大家帮你看看",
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

.image-section {
    margin-top: 28rpx;
    padding: 24rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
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
    height: 184rpx;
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
    font-size: 18rpx;
    line-height: 1.5;
}

.visibility-section {
    margin-top: 28rpx;
    padding: 24rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
}

.visibility-title,
.category-title {
    display: block;
    font-size: 23rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
}

.visibility-options {
    display: flex;
    gap: 14rpx;
    margin-top: 16rpx;
}

.visibility-option {
    flex: 1;
    min-width: 0;
    padding: 18rpx;
    border: 2rpx solid #c8c1b8;
    background: #f9f8f6;
}

.visibility-option.active {
    border-color: #1a1a1a;
    background: #fff2ed;
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}

.visibility-name {
    display: block;
    font-size: 24rpx;
    font-weight: 900;
}

.visibility-copy {
    display: block;
    margin-top: 7rpx;
    color: #817a72;
    font-size: 18rpx;
    line-height: 1.45;
}

.category-section {
    margin-top: 24rpx;
    padding-top: 20rpx;
    border-top: 1rpx dashed #c8c1b8;
}

.category-list {
    display: flex;
    flex-wrap: wrap;
    gap: 10rpx;
    margin-top: 14rpx;
}

.category-chip {
    padding: 9rpx 17rpx;
    border: 1rpx solid #c8c1b8;
    color: #746e68;
    font-size: 19rpx;
}

.category-chip.active {
    border-color: #1a1a1a;
    background: #1a1a1a;
    color: #fffaf3;
}

.vote-target-section {
    margin-top: 24rpx;
    padding-top: 20rpx;
    border-top: 1rpx dashed #c8c1b8;
}

.vote-target-list {
    display: flex;
    gap: 12rpx;
    margin-top: 14rpx;
}

.vote-target {
    flex: 1;
    min-width: 0;
    padding: 14rpx 8rpx;
    border: 2rpx solid #c8c1b8;
    background: #f9f8f6;
    text-align: center;
}

.vote-target.active {
    border-color: #1a1a1a;
    background: #fff2ed;
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}

.vote-target-name {
    display: block;
    font-size: 22rpx;
    font-weight: 900;
}

.vote-target-copy {
    display: block;
    margin-top: 4rpx;
    color: #817a72;
    font-size: 17rpx;
}

.agreement-card {
    display: flex;
    align-items: flex-start;
    gap: 16rpx;
    margin-top: 24rpx;
    padding: 20rpx 22rpx;
    border: 2rpx solid #cc4b37;
    background: #fff2ed;
}

.agreement-check {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 38rpx;
    height: 38rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    color: transparent;
    font-size: 24rpx;
    font-weight: 900;
    line-height: 1;
}

.agreement-check.active {
    background: #1a1a1a;
    color: #fff;
}

.agreement-copy {
    flex: 1;
    min-width: 0;
}

.agreement-title {
    display: block;
    color: #1a1a1a;
    font-size: 21rpx;
    font-weight: 900;
}

.agreement-desc {
    display: block;
    margin-top: 6rpx;
    color: #817a72;
    font-size: 18rpx;
    line-height: 1.5;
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
