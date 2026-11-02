<template>
    <view v-if="images.length > 0" class="gallery">
        <view class="gallery-head">
            <text class="gallery-title">相关图片</text>
            <text class="gallery-count">{{ images.length }}/3</text>
        </view>
        <view class="gallery-grid">
            <view
                v-for="(image, index) in images"
                :key="image.fileId"
                class="gallery-item"
                @click="$emit('preview', index)"
            >
                <image :src="image.url || image.fileId" mode="aspectFill" />
                <view
                    class="gallery-share"
                    @click.stop="shareImage(image)"
                >
                    分享
                </view>
                <view
                    v-if="canRemove"
                    class="gallery-remove"
                    @click.stop="$emit('remove', image.fileId)"
                >
                    ×
                </view>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import type { SpendImage } from "@/utils/spend-cloud";
import { shareSpendImage } from "@/utils/spend-images";

defineProps<{
    images: SpendImage[];
    canRemove?: boolean;
}>();

defineEmits<{
    preview: [index: number];
    remove: [fileId: string];
}>();

async function shareImage(image: SpendImage) {
    try {
        await shareSpendImage(image.url || image.fileId);
    } catch (error) {
        uni.showToast({
            title: error instanceof Error ? error.message : "图片分享失败",
            icon: "none",
        });
    }
}
</script>

<style scoped>
.gallery {
    margin-top: 26rpx;
    padding: 22rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
}

.gallery-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14rpx;
}

.gallery-title {
    font-size: 21rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
}

.gallery-count {
    color: #817a72;
    font-size: 17rpx;
}

.gallery-grid {
    display: flex;
    justify-content: space-between;
}

.gallery-item {
    position: relative;
    width: 31.5%;
    height: 188rpx;
    overflow: hidden;
    box-sizing: border-box;
    border: 1rpx solid #c8c1b8;
    background: #f2eee9;
}

.gallery-item image {
    width: 100%;
    height: 100%;
}

.gallery-remove {
    position: absolute;
    top: 8rpx;
    right: 8rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38rpx;
    height: 38rpx;
    background: rgba(26, 26, 26, 0.84);
    color: #fff;
    font-size: 27rpx;
    line-height: 1;
}

.gallery-share {
    position: absolute;
    bottom: 8rpx;
    left: 8rpx;
    padding: 5rpx 9rpx;
    background: rgba(26, 26, 26, 0.82);
    color: #fff;
    font-size: 16rpx;
    font-weight: 800;
}
</style>
