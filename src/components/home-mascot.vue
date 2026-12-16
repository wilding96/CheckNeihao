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
import { mascotSvg, artSrc, type MascotExpression } from "@/data/home-art";

const props = withDefaults(
    defineProps<{
        /** 渲染尺寸（rpx） */
        size?: number;
        /** 戳一戳计数：每次变化触发一次弹跳 */
        pokeNonce?: number;
        /** 情绪天气表情（idle/happy/wave/sleep/heart） */
        expression?: MascotExpression;
    }>(),
    {
        size: 260,
        pokeNonce: 0,
        expression: "idle",
    },
);

const src = computed(() => artSrc(mascotSvg(props.expression)));
const dimStyle = computed(() => ({
    width: `${props.size}rpx`,
    height: `${props.size}rpx`,
}));
const animClass = computed(() => `hm--anim-${props.expression}`);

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

/* 待机呼吸（所有表情默认） */
.hm--anim-idle,
.hm--anim-happy,
.hm--anim-wave,
.hm--anim-sleep,
.hm--anim-heart {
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
/* 微风：轻轻左右摆 */
.hm--anim-wave {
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
/* 开心：轻快小跳 */
.hm--anim-happy {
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
/* 阴天：缓慢下沉微动 */
.hm--anim-sleep {
    animation: hmDrowsy 3.6s ease-in-out infinite;
}
@keyframes hmDrowsy {
    0%,
    100% {
        transform: translateY(0);
    }
    50% {
        transform: translateY(5rpx) scaleY(0.985);
    }
}
/* 小雨：心跳脉动 */
.hm--anim-heart {
    animation: hmPulse 1.4s ease-in-out infinite;
}
@keyframes hmPulse {
    0%,
    100% {
        transform: scale(1);
    }
    40% {
        transform: scale(1.05);
    }
    70% {
        transform: scale(0.98);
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
