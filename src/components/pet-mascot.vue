<template>
    <view
        class="pet-mascot"
        :class="[
            `pet-mascot--${variant}`,
            animated ? `pet-mascot--${activeAction}` : 'pet-mascot--still',
        ]"
        :style="dimensionStyle"
        aria-hidden="true"
    >
        <view class="pet-mascot__body">
            <image
                class="pet-mascot__image"
                :src="imageSrc"
                mode="aspectFit"
            />
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import {
    getPetAction,
    type PetAction,
    type PetVisual,
} from "@/data/desktop-pets";
import { getPetImageSrc } from "@/composables/use-pet-companion";

type PetMascotVariant = "hero" | "companion" | "badge";

const props = withDefaults(
    defineProps<{
        visual: PetVisual;
        action?: PetAction;
        variant?: PetMascotVariant;
        size?: number;
        animated?: boolean;
    }>(),
    {
        action: "idle",
        variant: "companion",
        size: 0,
        animated: true,
    },
);

const activeAction = ref<PetAction>(props.action);
let resetTimer: ReturnType<typeof setTimeout> | null = null;

const defaultSize = computed(() => {
    if (props.variant === "hero") return 148;
    if (props.variant === "badge") return 58;
    return 76;
});

const dimensionStyle = computed(() => {
    const width = props.size || defaultSize.value;
    const height =
        props.variant === "badge" ? width : Math.round(width * 0.92);
    return {
        width: `${width}rpx`,
        height: `${height}rpx`,
    };
});

const imageSrc = computed(() =>
    getPetImageSrc(props.visual, activeAction.value),
);

function clearResetTimer() {
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = null;
}

function setAction(action: PetAction) {
    clearResetTimer();
    activeAction.value = props.animated ? action : "idle";
    if (!props.animated || action === "idle") return;

    const duration = getPetAction(action).duration;
    if (duration <= 0) return;
    resetTimer = setTimeout(() => {
        activeAction.value = "idle";
        resetTimer = null;
    }, duration);
}

watch(
    () => props.action,
    (action) => setAction(action),
    { immediate: true },
);

watch(
    () => props.animated,
    (animated) => {
        if (!animated) setAction("idle");
        else setAction(props.action);
    },
);

onBeforeUnmount(clearResetTimer);
</script>

<style scoped>
.pet-mascot {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    flex-shrink: 0;
    transform-origin: center bottom;
}

.pet-mascot__body {
    width: 100%;
    height: 100%;
    transform-origin: center bottom;
}

.pet-mascot__image {
    display: block;
    width: 100%;
    height: 100%;
}

.pet-mascot--badge {
    padding: 4rpx;
    overflow: hidden;
    border-radius: 50%;
    background: rgba(255, 253, 249, 0.92);
    box-shadow: 0 0 0 2rpx rgba(26, 26, 26, 0.08);
    box-sizing: border-box;
}

.pet-mascot--hero {
    filter: drop-shadow(6rpx 8rpx 0 rgba(26, 26, 26, 0.08));
}

.pet-mascot--idle .pet-mascot__body {
    animation: petCompanionIdle 3.8s ease-in-out infinite;
}

.pet-mascot--wave .pet-mascot__body {
    animation: petCompanionWave 1.4s cubic-bezier(0.3, 0.75, 0.25, 1);
}

.pet-mascot--heart .pet-mascot__body {
    animation: petCompanionHeart 1.4s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.pet-mascot--happy .pet-mascot__body {
    animation: petCompanionHappy 1.2s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.pet-mascot--spin .pet-mascot__body {
    animation: petCompanionSpin 1.1s cubic-bezier(0.3, 0.7, 0.25, 1);
}

.pet-mascot--shy .pet-mascot__body {
    animation: petCompanionShy 1.5s ease-in-out;
}

.pet-mascot--sleep .pet-mascot__body {
    animation: petCompanionSleep 2.4s ease-in-out;
}

.pet-mascot--mud_roll .pet-mascot__body,
.pet-mascot--back_scratch .pet-mascot__body {
    animation: petCompanionHappy 1.5s ease-in-out;
}

.pet-mascot--still .pet-mascot__body {
    animation: none;
}

@keyframes petCompanionIdle {
    0%,
    100% {
        transform: translateY(0) rotate(0deg);
    }
    50% {
        transform: translateY(-5rpx) rotate(-1deg);
    }
}

@keyframes petCompanionWave {
    0%,
    100% {
        transform: rotate(0deg);
    }
    20% {
        transform: rotate(-7deg) translateY(-4rpx);
    }
    40% {
        transform: rotate(6deg) translateY(-8rpx);
    }
    60% {
        transform: rotate(-5deg) translateY(-5rpx);
    }
    80% {
        transform: rotate(3deg) translateY(-2rpx);
    }
}

@keyframes petCompanionHeart {
    0%,
    100% {
        transform: scale(1);
    }
    35% {
        transform: scale(1.1) translateY(-8rpx);
    }
    62% {
        transform: scale(0.96) translateY(2rpx);
    }
}

@keyframes petCompanionHappy {
    0%,
    100% {
        transform: translateY(0) scale(1);
    }
    30% {
        transform: translateY(-16rpx) scale(1.04);
    }
    55% {
        transform: translateY(1rpx) scale(0.98);
    }
    78% {
        transform: translateY(-6rpx) scale(1.01);
    }
}

@keyframes petCompanionSpin {
    0% {
        transform: rotate(0deg) scale(1);
    }
    45% {
        transform: rotate(180deg) scale(0.92);
    }
    100% {
        transform: rotate(360deg) scale(1);
    }
}

@keyframes petCompanionShy {
    0%,
    100% {
        transform: translateX(0) rotate(0deg);
    }
    35% {
        transform: translateX(-8rpx) rotate(-5deg);
    }
    70% {
        transform: translateX(5rpx) rotate(3deg);
    }
}

@keyframes petCompanionSleep {
    0%,
    100% {
        transform: translateY(0) scaleY(1);
    }
    50% {
        transform: translateY(4rpx) scaleY(0.96);
    }
}

@media (prefers-reduced-motion: reduce) {
    .pet-mascot__body {
        animation: none !important;
    }
}
</style>
