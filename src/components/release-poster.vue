<template>
    <view class="poster">
        <!-- 彩纸层 -->
        <view class="confetti-layer">
            <text
                v-for="(e, i) in confettiParticles"
                :key="i"
                class="confetti-p"
                :class="'c' + ((i % 9) + 1)"
                :style="{
                    fontSize: e.size + 'rpx',
                    left: e.left + '%',
                    animationDelay: e.delay + 's',
                }"
            >
                {{ e.char }}
            </text>
        </view>

        <!-- 猫（右侧放大） -->
        <view class="poster-cat">
            <image :src="catSrc" mode="aspectFit" class="poster-cat-img" />
        </view>

        <!-- 治愈主文 -->
        <text class="poster-text">{{ message }}</text>

        <!-- 底部：二维码(左下) + 截屏保存(下方) -->
        <view class="poster-footer">
            <view class="poster-qr-group">
                <view class="poster-qr">
                    <image
                        :src="qrSrc"
                        mode="aspectFit"
                        class="poster-qr-img"
                    />
                </view>
                <text class="poster-hint">截屏保存</text>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { themeConfetti } from "@/data/release-themes";
import qrSrc from "@/static/erweima.jpg";
import cat1Src from "@/static/cats/cat-1.svg";
import cat2Src from "@/static/cats/cat-2.svg";
import cat3Src from "@/static/cats/cat-3.svg";
import cat4Src from "@/static/cats/cat-4.svg";

const catMap: Record<number, string> = {
    1: cat1Src,
    2: cat2Src,
    3: cat3Src,
    4: cat4Src,
};

const props = defineProps<{
    catVariant: number;
    message: string;
    confettiTheme?: string;
}>();

const catSrc = computed(() => catMap[props.catVariant] ?? cat1Src);

const confettiParticles = computed(() => {
    const set =
        themeConfetti[props.confettiTheme ?? "default"] ??
        themeConfetti.default;
    return set.map((char) => ({
        char,
        size: 24 + Math.floor(Math.random() * 20),
        delay: Math.random() * 0.35,
        left: 10 + Math.floor(Math.random() * 80),
    }));
});
</script>

<style scoped>
.poster {
    position: relative;
    border: 2rpx solid #1a1a1a;
    padding: 64rpx 40rpx 40rpx;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    background: #f9f8f6;
    overflow: hidden;
    animation: posterIn 0.5s ease;
    margin-bottom: 36rpx;
    width: 100%;
    box-sizing: border-box;
}
@keyframes posterIn {
    from {
        opacity: 0;
        transform: translateY(12rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* ── 猫（右侧放大） ── */
.poster-cat {
    position: absolute;
    right: -20rpx;
    top: 50%;
    transform: translateY(-50%);
    width: 320rpx;
    height: 320rpx;
    opacity: 0.75;
    pointer-events: none;
    z-index: 1;
}
.poster-cat-img {
    width: 100%;
    height: 100%;
}

/* ── 主文案 ── */
.poster-text {
    font-size: 30rpx;
    font-weight: 400;
    line-height: 2;
    white-space: pre-line;
    position: relative;
    z-index: 2;
    color: #333;
    font-style: italic;
    padding-top: 12rpx;
    padding-right: 180rpx;
}

/* ── 底部：二维码 + 截屏保存（左下角） ── */
.poster-footer {
    margin-top: 56rpx;
}
.poster-qr-group {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6rpx;
}
.poster-qr {
    width: 120rpx;
    height: 120rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    overflow: hidden;
}
.poster-qr-img {
    width: 100%;
    height: 100%;
}
.poster-hint {
    margin-left: 15rpx;
    font-size: 20rpx;
    color: #888;
    letter-spacing: 2rpx;
}

/* ── 彩纸 ── */
.confetti-layer {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 5;
}
.confetti-p {
    position: absolute;
    opacity: 0;
}
.c1 {
    animation: b1 2s ease forwards;
}
.c2 {
    animation: b2 2s ease forwards;
    animation-delay: 0.06s;
}
.c3 {
    animation: b3 2.2s ease forwards;
    animation-delay: 0.1s;
}
.c4 {
    animation: b1 2.4s ease forwards;
    animation-delay: 0.14s;
}
.c5 {
    animation: b2 2.6s ease forwards;
    animation-delay: 0.08s;
}
.c6 {
    animation: b3 2.3s ease forwards;
    animation-delay: 0.12s;
}
.c7 {
    animation: b1 2s ease forwards;
    animation-delay: 0.18s;
}
.c8 {
    animation: b2 2.5s ease forwards;
    animation-delay: 0.16s;
}
.c9 {
    animation: b3 2.1s ease forwards;
    animation-delay: 0.04s;
}

@keyframes b1 {
    0% {
        opacity: 0;
        transform: translateY(0) scale(0) rotate(0deg);
    }
    10% {
        opacity: 1;
        transform: translateY(-25px) scale(1.5) rotate(30deg);
    }
    30% {
        opacity: 0.9;
        transform: translateY(-80px) scale(1.2) rotate(120deg);
    }
    60% {
        opacity: 0.5;
        transform: translateY(-150px) scale(0.6) rotate(280deg);
    }
    100% {
        opacity: 0;
        transform: translateY(-210px) scale(0.1) rotate(420deg);
    }
}
@keyframes b2 {
    0% {
        opacity: 0;
        transform: translateY(0) scale(0) rotate(0deg);
    }
    10% {
        opacity: 1;
        transform: translateY(-25px) scale(1.5) rotate(-30deg);
    }
    30% {
        opacity: 0.9;
        transform: translateY(-80px) scale(1.2) rotate(-120deg);
    }
    60% {
        opacity: 0.5;
        transform: translateY(-150px) scale(0.6) rotate(-280deg);
    }
    100% {
        opacity: 0;
        transform: translateY(-210px) scale(0.1) rotate(-420deg);
    }
}
@keyframes b3 {
    0% {
        opacity: 0;
        transform: translateY(0) scale(0) rotate(0deg);
    }
    10% {
        opacity: 1;
        transform: translateY(-30px) scale(1.6) rotate(15deg);
    }
    30% {
        opacity: 0.9;
        transform: translateY(-90px) scale(1.3) rotate(80deg);
    }
    60% {
        opacity: 0.5;
        transform: translateY(-180px) scale(0.6) rotate(200deg);
    }
    100% {
        opacity: 0;
        transform: translateY(-250px) scale(0.1) rotate(360deg);
    }
}
</style>
