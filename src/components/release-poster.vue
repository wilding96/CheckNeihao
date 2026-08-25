<template>
    <view class="poster">
        <!-- 噪点颗粒层 -->
        <view class="poster-noise"></view>

        <!-- 裁切标记（印刷四角） -->
        <view class="poster-trim poster-trim-tl"></view>
        <view class="poster-trim poster-trim-tr"></view>
        <view class="poster-trim poster-trim-bl"></view>
        <view class="poster-trim poster-trim-br"></view>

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

        <!-- 猫（右侧放大）+ 背景底色 -->
        <view class="poster-cat" :style="catBgStyle">
            <image :src="catSvg" mode="aspectFit" class="poster-cat-img" />
            <!-- 异色闪光星星 -->
            <view v-if="isShiny" class="shiny-sparks">
                <text
                    v-for="(s, i) in sparkStars"
                    :key="i"
                    class="spark-star"
                    :class="'st' + ((i % 5) + 1)"
                    :style="s.style"
                >{{ s.char }}</text>
            </view>
        </view>

        <!-- 诊断书抬头（人格化） -->
        <view v-if="personaName" class="poster-head">
            <text class="poster-head-kicker">NEI HAO · 内耗诊断书</text>
            <text class="poster-head-stamp">已确诊 · 「{{ personaName }}」</text>
        </view>

        <!-- 治愈主文 -->
        <text v-if="personaPrescription" class="poster-rx-label">今日处方</text>
        <text class="poster-text">{{ displayMessage }}</text>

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
import { computed, ref, watch, onMounted } from "vue";
import { themeConfetti } from "@/data/release-themes";
import { useCatGenerator } from "@/composables/use-cat-generator";
import qrSrc from "@/static/erweima.jpg";

const props = defineProps<{
    message: string;
    personaName?: string;
    personaPrescription?: string;
    confettiTheme?: string;
    forceShiny?: boolean;
}>();

// 海报主文：有人格处方时用处方（诊断书），否则回落到随机治愈语
const displayMessage = computed(() => props.personaPrescription || props.message);

const { svg, randomize, isShiny, setForceShiny } = useCatGenerator(undefined, props.forceShiny ?? false);

watch(() => props.forceShiny, (v) => {
    setForceShiny(v ?? false);
});

onMounted(() => {
    randomize();
});

const catSvg = computed(() => svg.value);

// 异色闪光星星
const STAR_CHARS = ["✦", "✧", "✦", "✨", "✧", "✦", "★", "✧", "✦", "⚝", "✧", "✦"];
const STAR_POSITIONS = [
  { l: -2, t: 5 }, { l: 28, t: -2 }, { l: 58, t: 3 }, { l: 87, t: -1 },
  { l: -2, t: 28 }, { l: 94, t: 14 }, { l: -1, t: 52 }, { l: 95, t: 42 },
  { l: 4, t: 78 }, { l: 88, t: 74 }, { l: 22, t: 96 }, { l: 68, t: 95 },
];
const sparkStars = computed(() =>
  STAR_CHARS.map((ch, i) => {
    const pos = STAR_POSITIONS[i];
    const size = 12 + ((i * 5) % 10);
    const dur = (1.8 + ((i * 0.37) % 2.2)).toFixed(2);
    const del = (i * 0.19).toFixed(2);
    return {
      char: ch,
      style: {
        left: pos.l + "%",
        top: pos.t + "%",
        fontSize: size + "px",
        "--dur": dur + "s",
        "--del": del + "s",
      },
    };
  }),
);

// 猫背景色：从当前配色中选一个柔和色
const catBgStyle = computed(() => {
    const paleColors = [
        "rgba(235,159,39,0.12)",
        "rgba(154,153,149,0.12)",
        "rgba(248,236,210,0.18)",
        "rgba(58,41,22,0.06)",
        "rgba(212,160,86,0.12)",
        "rgba(240,160,48,0.15)",
    ];
    const color = paleColors[Math.floor(Math.random() * paleColors.length)];
    return { backgroundColor: color };
});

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

/* ── 噪点颗粒 ── */
.poster-noise {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
    opacity: 0.5;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    background-repeat: repeat;
    background-size: 120px 120px;
    mix-blend-mode: multiply;
}

/* ── 裁切标记（印刷四角） ── */
.poster-trim {
    position: absolute;
    width: 24rpx;
    height: 24rpx;
    pointer-events: none;
    z-index: 6;
}
.poster-trim-tl { top: 8rpx; left: 8rpx; border-top: 3rpx solid #1a1a1a; border-left: 3rpx solid #1a1a1a; }
.poster-trim-tr { top: 8rpx; right: 8rpx; border-top: 3rpx solid #1a1a1a; border-right: 3rpx solid #1a1a1a; }
.poster-trim-bl { bottom: 8rpx; left: 8rpx; border-bottom: 3rpx solid #1a1a1a; border-left: 3rpx solid #1a1a1a; }
.poster-trim-br { bottom: 8rpx; right: 8rpx; border-bottom: 3rpx solid #1a1a1a; border-right: 3rpx solid #1a1a1a; }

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

/* ── 猫（右侧放大 + 半透明底色） ── */
.poster-cat {
    position: absolute;
    right: 0rpx;
    top: 50%;
    transform: translateY(-50%);
    width: 340rpx;
    height: 340rpx;
    opacity: 0.85;
    pointer-events: none;
    z-index: 1;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 60rpx;
}
.poster-cat-img {
    width: 100%;
    height: 100%;
}

/* ── 诊断书抬头（人格化） ── */
.poster-head {
    position: relative;
    z-index: 2;
    margin-bottom: 20rpx;
    padding-bottom: 16rpx;
    border-bottom: 2rpx solid #1a1a1a;
    display: flex;
    flex-direction: column;
    gap: 6rpx;
    padding-right: 180rpx;
}
.poster-head-kicker {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 3rpx;
    color: #888;
}
.poster-head-stamp {
    font-size: 32rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #cc4b37;
}

/* ── 今日处方标签 ── */
.poster-rx-label {
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #cc4b37;
    display: block;
    margin-bottom: 6rpx;
    position: relative;
    z-index: 2;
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

/* ── 异色闪光星星 ── */
.shiny-sparks {
    position: absolute;
    top: -14px;
    left: -14px;
    width: calc(100% + 28px);
    height: calc(100% + 28px);
    pointer-events: none;
    z-index: 6;
    overflow: visible;
}
.spark-star {
    position: absolute;
    opacity: 0;
    animation: sparkleTwinkle var(--dur) ease-in-out infinite;
    animation-delay: var(--del);
}
.st1 { animation: sparkleTwinkle 2s ease-in-out infinite; }
.st2 { animation: sparkleTwinkle 2.2s ease-in-out infinite; }
.st3 { animation: sparkleTwinkle 1.8s ease-in-out infinite; }
.st4 { animation: sparkleTwinkle 2.5s ease-in-out infinite; }
.st5 { animation: sparkleTwinkle 2.1s ease-in-out infinite; }
@keyframes sparkleTwinkle {
    0%, 100% { opacity: 0; transform: scale(0.2) rotate(0deg); }
    25% { opacity: 1; transform: scale(1.15) rotate(60deg); }
    50% { opacity: 0.2; transform: scale(0.6) rotate(120deg); }
    75% { opacity: 0.85; transform: scale(1.05) rotate(180deg); }
}
</style>
