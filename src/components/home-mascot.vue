<template>
    <view
        class="hm"
        :class="animClass"
        :style="dimStyle"
        aria-hidden="true"
    >
        <image
            class="hm__img"
            :class="{ 'hm__img--bounce': bounceTick > 0 }"
            :key="bounceTick"
            :src="src"
            mode="aspectFit"
        />
    </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { MASCOT, type MascotPose } from "@/data/home-art";

const props = withDefaults(
    defineProps<{
        /** 渲染尺寸（rpx） */
        size?: number;
        /** 戳一戳计数：每次变化触发一次弹跳 */
        pokeNonce?: number;
        /** 吉祥物姿态（main/back/peek/star） */
        pose?: MascotPose;
    }>(),
    {
        size: 260,
        pokeNonce: 0,
        pose: "main",
    },
);

const src = computed(() => MASCOT[props.pose]);
const dimStyle = computed(() => ({
    width: `${props.size}rpx`,
    height: `${props.size}rpx`,
}));
const animClass = computed(() => `hm--anim-${props.pose}`);

const bounceTick = ref(0);
watch(
    () => props.pokeNonce,
    (value) => {
        if (value > 0) bounceTick.value += 1;
    },
);
</script>

<style scoped>
.hm {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    flex-shrink: 0;
    transform-origin: center bottom;
}
.hm__img {
    display: block;
    width: 100%;
    height: 100%;
}

/* 待机呼吸（默认 / 探头） */
.hm--anim-main,
.hm--anim-peek {
    animation: hmBreathe 3.2s ease-in-out infinite;
}
@keyframes hmBreathe {
    0%,
    100% {
        transform: translateY(0) scale(1);
    }
    50% {
        transform: translateY(-6rpx) scale(1.015);
    }
}
/* 抱星星：轻快小跳 */
.hm--anim-star {
    animation: hmHop 1.6s ease-in-out infinite;
}
@keyframes hmHop {
    0%,
    100% {
        transform: translateY(0) scale(1);
    }
    40% {
        transform: translateY(-12rpx) scale(1.04);
    }
    70% {
        transform: translateY(0) scale(0.98);
    }
}
/* 转身：轻轻左右摆 */
.hm--anim-back {
    animation: hmSway 2.4s ease-in-out infinite;
}
@keyframes hmSway {
    0%,
    100% {
        transform: rotate(0deg) translateY(0);
    }
    35% {
        transform: rotate(2.5deg) translateY(-4rpx);
    }
    70% {
        transform: rotate(-2.5deg) translateY(0);
    }
}

/* 戳一戳弹跳（独立作用在图片上，不与呼吸冲突） */
.hm__img--bounce {
    animation: hmBounce 0.5s cubic-bezier(0.3, 0.75, 0.25, 1);
}
@keyframes hmBounce {
    0% {
        transform: translateY(0) scale(1);
    }
    35% {
        transform: translateY(-16rpx) scale(1.04);
    }
    70% {
        transform: translateY(0) scale(0.96);
    }
    100% {
        transform: translateY(0) scale(1);
    }
}

@media (prefers-reduced-motion: reduce) {
    .hm,
    .hm__img--bounce {
        animation: none !important;
    }
}
</style>
