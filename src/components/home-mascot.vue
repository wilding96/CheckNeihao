<template>
    <view class="hm" :style="dimStyle" aria-hidden="true">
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
import { mascotSvg, artSrc } from "@/data/home-art";

const props = withDefaults(
    defineProps<{
        /** 渲染尺寸（rpx） */
        size?: number;
        /** 戳一戳计数：每次变化触发一次弹跳 */
        pokeNonce?: number;
    }>(),
    {
        size: 260,
        pokeNonce: 0,
    },
);

const src = computed(() => artSrc(mascotSvg()));
const dimStyle = computed(() => ({
    width: `${props.size}rpx`,
    height: `${props.size}rpx`,
}));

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
    .hm__img--bounce {
        animation: none;
    }
}
</style>
