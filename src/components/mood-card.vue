<template>
    <view
        class="mood-card"
        :class="[
            `mood-card--${width}`,
            {
                'mood-card--empty': !card,
                'mood-card--egg': card?.kind === 'egg',
            },
        ]"
        :style="cardStyle"
    >
        <view
            class="mood-card__inner"
            :class="{ 'mood-card__inner--back': side === 'back' }"
        >
            <view class="mood-card__face mood-card__face--front">
                <image
                    v-if="card"
                    class="mood-card__art"
                    :src="frontImage"
                    mode="aspectFill"
                />
                <template v-if="card && card.kind === 'egg'">
                    <view class="mood-card__egg-glow" />
                    <view class="mood-card__holo" />
                    <view class="mood-card__holo mood-card__holo--alt" />
                    <view class="mood-card__sparkles">
                        <view
                            v-for="(spark, index) in eggSparks"
                            :key="index"
                            class="mood-card__spark"
                            :style="sparkStyle(spark)"
                        />
                    </view>
                    <view class="mood-card__seal" :style="sealStyle">
                        <view class="mood-card__seal-glow" />
                        <view class="mood-card__seal-ring" />
                        <text class="mood-card__seal-word" :style="sealWordStyle"
                            >彩蛋</text
                        >
                        <text
                            class="mood-card__seal-label"
                            :style="sealLabelStyle"
                            >SPECIAL</text
                        >
                        <view
                            class="mood-card__seal-spark mood-card__seal-spark--one"
                        />
                        <view
                            class="mood-card__seal-spark mood-card__seal-spark--two"
                        />
                    </view>
                </template>
                <view
                    v-if="card"
                    class="mood-card__content"
                    :class="`mood-card__content--${card.kind}`"
                >
                    <view class="mood-card__kicker" :style="kickerStyle">
                        <view class="mood-card__kicker-dot" />
                        <text>
                            {{ card.kind === "egg" ? "彩蛋卡" : "普通卡" }} · NEI HAO
                        </text>
                    </view>
                    <text class="mood-card__name" :style="nameStyle">{{ card.name }}</text>
                    <view class="mood-card__rule" :style="ruleStyle" />
                    <view class="mood-card__message" :style="messageStyle">
                        <text
                            v-for="(line, index) in messageLines"
                            :key="index"
                            class="mood-card__message-line"
                            >{{ line }}</text
                        >
                    </view>
                    <view class="mood-card__pet" @click.stop="pokePet">
                        <PetMascot
                            :visual="card.pet"
                            :action="petAction"
                            :size="petSize"
                            variant="hero"
                        />
                    </view>
                    <view class="mood-card__footer" :style="footerStyle">
                        <text class="mood-card__serial">{{ card.serial }}</text>
                        <view
                            v-if="card.kind !== 'egg'"
                            class="mood-card__power"
                            :style="powerStyle"
                        >
                            <text
                                class="mood-card__power-label"
                                :style="powerLabelStyle"
                                >能量</text
                            >
                            <view
                                class="mood-card__power-cells"
                                :style="powerCellsStyle"
                            >
                                <view
                                    v-for="cell in 5"
                                    :key="cell"
                                    class="mood-card__power-cell"
                                    :class="{
                                        'mood-card__power-cell--on':
                                            cell <= powerCells,
                                    }"
                                    :style="{
                                        ...powerCellStyle,
                                        animationDelay: `${(cell - 1) * 0.24}s`,
                                    }"
                                />
                            </view>
                            <text
                                class="mood-card__power-value"
                                :style="powerValueStyle"
                                >{{ card.energy }}</text
                            >
                        </view>
                    </view>
                </view>
            </view>
            <view class="mood-card__face mood-card__face--back">
                <image
                    class="mood-card__art"
                    :src="MOOD_CARD_BACK_IMAGE"
                    mode="aspectFill"
                />
                <view class="mood-card__gloss" />
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import PetMascot from "@/components/pet-mascot.vue";
import type { PetAction } from "@/data/desktop-pets";
import {
    MOOD_CARD_BACK_IMAGE,
    MOOD_CARD_TEMPLATES,
    type MoodCard,
} from "@/data/mood-cards";

const props = withDefaults(
    defineProps<{
        card?: MoodCard | null;
        side?: "front" | "back";
        width?: number;
    }>(),
    {
        card: null,
        side: "front",
        width: 600,
    },
);

const frontImage = computed(() =>
    props.card ? MOOD_CARD_TEMPLATES[props.card.kind].frontImage : "",
);

const petSize = computed(() =>
    Math.round(props.width * (props.card?.kind === "egg" ? 0.44 : 0.52)),
);

const kickerStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.036)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.004)}rpx`,
}));

const nameStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.108)}rpx`,
}));

const ruleStyle = computed(() => ({
    width: `${Math.round(props.width * 0.1)}rpx`,
}));

const messageStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.052)}rpx`,
}));

const messageLines = computed(() => {
    const message = props.card?.message ?? "";
    const breakIndex = message.indexOf("，");
    if (breakIndex < 0 || breakIndex === message.length - 1) {
        return [message];
    }
    return [
        message.slice(0, breakIndex + 1),
        message.slice(breakIndex + 1),
    ];
});

const footerStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.032)}rpx`,
    gap: `${Math.round(props.width * 0.027)}rpx`,
}));

const powerStyle = computed(() => ({
    gap: `${Math.round(props.width * 0.012)}rpx`,
}));

const powerCellsStyle = computed(() => ({
    gap: `${Math.round(props.width * 0.009)}rpx`,
}));

const powerCellStyle = computed(() => ({
    width: `${Math.round(props.width * 0.034)}rpx`,
    height: `${Math.round(props.width * 0.02)}rpx`,
    borderRadius: `${Math.round(props.width * 0.007)}rpx`,
}));

const powerLabelStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.026)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.003)}rpx`,
}));

const powerValueStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.036)}rpx`,
}));

const sealWordStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.075)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.006)}rpx`,
}));

const sealLabelStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.017)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.006)}rpx`,
}));

interface EggSpark {
    x: number;
    y: number;
    size: number;
    delay: number;
}

const eggSparks: EggSpark[] = [
    { x: 16, y: 16, size: 0.036, delay: 0 },
    { x: 82, y: 22, size: 0.022, delay: 0.7 },
    { x: 9, y: 42, size: 0.02, delay: 1.4 },
    { x: 79, y: 47, size: 0.026, delay: 2.1 },
    { x: 21, y: 68, size: 0.034, delay: 2.8 },
    { x: 68, y: 35, size: 0.018, delay: 3.5 },
    { x: 64, y: 74, size: 0.022, delay: 4.2 },
    { x: 31, y: 28, size: 0.016, delay: 1.1 },
    { x: 52, y: 18, size: 0.018, delay: 2.5 },
    { x: 88, y: 62, size: 0.026, delay: 0.4 },
    { x: 13, y: 57, size: 0.016, delay: 3.1 },
    { x: 42, y: 60, size: 0.02, delay: 4.8 },
    { x: 55, y: 84, size: 0.017, delay: 5.4 },
    { x: 36, y: 45, size: 0.015, delay: 3.9 },
    { x: 74, y: 14, size: 0.019, delay: 5.9 },
];

function sparkStyle(spark: EggSpark) {
    const size = Math.round(props.width * spark.size);
    return {
        top: `${spark.y}%`,
        left: `${spark.x}%`,
        width: `${size}rpx`,
        height: `${size}rpx`,
        animationDelay: `${spark.delay}s`,
    };
}

const powerCells = computed(() => {
    const energy = props.card?.energy ?? 0;
    return Math.max(1, Math.min(5, Math.ceil(energy / 20)));
});

const PET_POKE_ACTIONS: PetAction[] = [
    "wave",
    "happy",
    "heart",
    "spin",
    "shy",
    "sleep",
];
const petAction = ref<PetAction>(initialPetAction());
let pokeIndex = 0;

function initialPetAction(): PetAction {
    return props.card?.kind === "egg" ? "happy" : "idle";
}

function pokePet() {
    const action = PET_POKE_ACTIONS[pokeIndex % PET_POKE_ACTIONS.length];
    pokeIndex += 1;
    petAction.value = action;
}

watch(
    () => props.card?.id,
    () => {
        pokeIndex = 0;
        petAction.value = initialPetAction();
    },
);

const sealStyle = computed(() => {
    const size = Math.round(props.width * 0.227);
    return {
        width: `${size}rpx`,
        height: `${size}rpx`,
        right: `${Math.round(props.width * 0.0655)}rpx`,
        bottom: `${Math.round(props.width * 0.066)}rpx`,
    };
});

const cardStyle = computed(() => ({
    width: `${props.width}rpx`,
    height: `${Math.round(props.width * (4 / 3))}rpx`,
}));
</script>

<style scoped>
.mood-card {
    position: relative;
    flex-shrink: 0;
    perspective: 1800rpx;
    border-radius: 30rpx;
    box-shadow:
        0 30rpx 70rpx rgba(88, 64, 54, 0.2),
        0 10rpx 24rpx rgba(88, 64, 54, 0.1);
}

.mood-card--egg {
    box-shadow:
        0 30rpx 70rpx rgba(88, 64, 54, 0.2),
        0 10rpx 24rpx rgba(88, 64, 54, 0.1),
        0 0 42rpx rgba(168, 120, 255, 0.34),
        0 0 82rpx rgba(90, 210, 255, 0.18);
}

.mood-card--egg::before {
    content: "";
    position: absolute;
    top: -26rpx;
    right: -26rpx;
    bottom: -26rpx;
    left: -26rpx;
    z-index: 0;
    border-radius: 44rpx;
    background: radial-gradient(
        ellipse at 50% 50%,
        rgba(178, 130, 255, 0.26) 0%,
        rgba(120, 220, 255, 0.16) 42%,
        rgba(255, 255, 255, 0) 72%
    );
    animation: eggAura 4.2s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__inner {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform 0.68s cubic-bezier(0.22, 0.8, 0.24, 1);
}

.mood-card__inner--back {
    transform: rotateY(180deg);
}

.mood-card__face {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    overflow: hidden;
    border-radius: 30rpx;
    backface-visibility: hidden;
    background: #fffaf2;
}

.mood-card__face--front {
    transform: rotateY(0deg);
}

.mood-card--egg .mood-card__face--front {
    box-shadow: inset 0 0 0 2rpx rgba(255, 255, 255, 0.3);
}

.mood-card__face--back {
    transform: rotateY(180deg);
}

.mood-card__art {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 100%;
}

.mood-card__egg-glow {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    background: radial-gradient(
        circle at 50% 42%,
        rgba(255, 228, 178, 0.24) 0%,
        rgba(255, 228, 178, 0) 58%
    );
    animation: eggGlow 4.8s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__holo {
    position: absolute;
    top: -30%;
    bottom: -30%;
    left: -70%;
    z-index: 1;
    width: 54%;
    background: linear-gradient(
        105deg,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 255, 255, 0.48) 32%,
        rgba(161, 231, 255, 0.34) 48%,
        rgba(255, 190, 241, 0.34) 62%,
        rgba(255, 255, 255, 0) 100%
    );
    transform: skewX(-14deg) translateX(-30%);
    opacity: 0;
    animation: holoSweep 4.8s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__holo--alt {
    top: -20%;
    bottom: -20%;
    left: -55%;
    width: 38%;
    background: linear-gradient(
        78deg,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 155, 220, 0.3) 38%,
        rgba(140, 255, 224, 0.28) 54%,
        rgba(255, 235, 160, 0.24) 68%,
        rgba(255, 255, 255, 0) 100%
    );
    animation-duration: 6.6s;
    animation-delay: 2.3s;
}

.mood-card__sparkles {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 3;
    pointer-events: none;
}

.mood-card__spark {
    position: absolute;
    width: 15rpx;
    height: 15rpx;
    background: rgba(255, 250, 224, 0.96);
    box-shadow: 0 0 12rpx rgba(255, 240, 170, 0.95);
    border-radius: 4rpx;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        100% 50%,
        61% 65%,
        50% 100%,
        39% 65%,
        0% 50%,
        39% 35%
    );
    opacity: 0;
    animation: sparkFloat 4.6s ease-in-out infinite;
}

.mood-card__seal {
    position: absolute;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #cc4b37;
    pointer-events: none;
}

.mood-card__seal-ring {
    position: absolute;
    top: 6%;
    right: 6%;
    bottom: 6%;
    left: 6%;
    border: 1rpx dashed rgba(204, 75, 55, 0.42);
    border-radius: 50%;
    animation: sealSpin 14s linear infinite;
}

.mood-card__seal::after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    border: 2rpx solid rgba(204, 75, 55, 0.45);
    border-radius: 50%;
    animation: sealPulse 2.8s ease-out infinite;
    pointer-events: none;
}

.mood-card__seal-glow {
    position: absolute;
    top: -14%;
    right: -14%;
    bottom: -14%;
    left: -14%;
    border-radius: 50%;
    background: radial-gradient(
        circle,
        rgba(255, 226, 150, 0.55) 0%,
        rgba(255, 158, 116, 0.26) 46%,
        rgba(255, 158, 116, 0) 72%
    );
    animation: sealGlow 3s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__seal-word {
    position: relative;
    z-index: 1;
    font-weight: 800;
    line-height: 1;
    color: #cf4027;
    text-shadow:
        0 0 6rpx rgba(255, 244, 200, 0.95),
        0 0 16rpx rgba(255, 184, 96, 0.85),
        0 0 32rpx rgba(255, 126, 150, 0.55);
    animation: sealWordGlow 3.2s ease-in-out infinite;
}

.mood-card__seal-label {
    position: relative;
    z-index: 1;
    margin-top: 7rpx;
    font-weight: 600;
    color: #cc4b37;
    opacity: 0.7;
}

.mood-card__seal-spark {
    position: absolute;
    z-index: 2;
    width: 10rpx;
    height: 10rpx;
    background: rgba(255, 247, 217, 0.96);
    box-shadow: 0 0 10rpx rgba(255, 226, 140, 0.95);
    border-radius: 3rpx;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        100% 50%,
        61% 65%,
        50% 100%,
        39% 65%,
        0% 50%,
        39% 35%
    );
    opacity: 0;
    animation: sparkFloat 4.6s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__seal-spark--one {
    top: 12%;
    right: 12%;
    animation-delay: 0.9s;
}

.mood-card__seal-spark--two {
    bottom: 14%;
    left: 10%;
    width: 8rpx;
    height: 8rpx;
    animation-delay: 2.6s;
}

.mood-card__content {
    position: absolute;
    top: 8.5%;
    right: 10.5%;
    bottom: 10.5%;
    left: 10.5%;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    color: #4a3f38;
}

.mood-card__kicker {
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 7rpx 20rpx;
    border: 1rpx solid rgba(167, 154, 141, 0.28);
    border-radius: 999rpx;
    background: rgba(255, 253, 247, 0.72);
    line-height: 1.2;
    color: #9c8f82;
}

.mood-card__kicker-dot {
    flex-shrink: 0;
    width: 8rpx;
    height: 8rpx;
    border-radius: 50%;
    background: #d98a6a;
    box-shadow: 0 0 8rpx rgba(217, 138, 106, 0.5);
}

.mood-card__content--egg .mood-card__kicker {
    border-color: rgba(204, 75, 55, 0.32);
    background: rgba(255, 248, 240, 0.78);
    color: #b8462f;
}

.mood-card__content--egg .mood-card__kicker-dot {
    background: #cc4b37;
    box-shadow: 0 0 8rpx rgba(204, 75, 55, 0.6);
}

.mood-card__name {
    margin-top: 18rpx;
    font-weight: 700;
    letter-spacing: 3rpx;
    line-height: 1.1;
}

.mood-card__rule {
    height: 4rpx;
    margin-top: 14rpx;
    border-radius: 999rpx;
    background: linear-gradient(
        90deg,
        rgba(216, 155, 118, 0),
        #d89b76 22%,
        #e6b494 50%,
        #d89b76 78%,
        rgba(216, 155, 118, 0)
    );
    box-shadow: 0 2rpx 6rpx rgba(216, 155, 118, 0.28);
}

.mood-card__content--egg .mood-card__rule {
    background: linear-gradient(
        90deg,
        rgba(204, 75, 55, 0),
        #cc4b37 22%,
        #e26a4f 50%,
        #cc4b37 78%,
        rgba(204, 75, 55, 0)
    );
    box-shadow: 0 2rpx 6rpx rgba(204, 75, 55, 0.3);
}

.mood-card__message {
    margin-top: 16rpx;
    max-width: 94%;
    line-height: 1.55;
    color: #74675d;
}

.mood-card__message-line {
    display: block;
}

.mood-card__pet {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    width: 100%;
    filter: drop-shadow(0 12rpx 18rpx rgba(120, 90, 72, 0.18));
    cursor: pointer;
}

.mood-card--egg .mood-card__pet {
    padding-right: 10%;
}

.mood-card__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    letter-spacing: 1rpx;
    color: #a19385;
}

.mood-card__power {
    display: flex;
    align-items: center;
    flex-shrink: 0;
}

.mood-card__power-cells {
    display: flex;
    align-items: center;
}

.mood-card__power-cell {
    flex-shrink: 0;
    background: rgba(116, 103, 93, 0.14);
    box-shadow: inset 0 0 0 1rpx rgba(116, 103, 93, 0.1);
}

.mood-card__power-cell--on {
    background: linear-gradient(135deg, #ffc27e 0%, #ff8fae 100%);
    box-shadow: 0 0 10rpx rgba(255, 143, 174, 0.45);
    opacity: 0.85;
    animation: powerPulse 3.6s ease-in-out infinite;
}

.mood-card__power-label {
    color: #a19385;
}

.mood-card__power-value {
    font-weight: 700;
    letter-spacing: 0;
    color: #837466;
}

.mood-card__gloss {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: linear-gradient(
        118deg,
        rgba(255, 255, 255, 0) 28%,
        rgba(255, 255, 255, 0.22) 46%,
        rgba(255, 255, 255, 0) 62%
    );
    pointer-events: none;
}

@keyframes eggGlow {
    0%,
    100% {
        opacity: 0.55;
        transform: scale(0.96);
    }
    50% {
        opacity: 1;
        transform: scale(1.03);
    }
}

@keyframes eggAura {
    0%,
    100% {
        opacity: 0.5;
        transform: scale(0.98);
    }
    50% {
        opacity: 0.9;
        transform: scale(1.02);
    }
}

@keyframes sealGlow {
    0%,
    100% {
        opacity: 0.45;
        transform: scale(0.92);
    }
    50% {
        opacity: 0.95;
        transform: scale(1.08);
    }
}

@keyframes sealWordGlow {
    0%,
    100% {
        opacity: 0.9;
        transform: scale(1);
    }
    50% {
        opacity: 1;
        transform: scale(1.045);
    }
}

@keyframes holoSweep {
    0%,
    58% {
        transform: translateX(-30%) skewX(-14deg);
        opacity: 0;
    }
    68% {
        opacity: 0.66;
    }
    92%,
    100% {
        transform: translateX(310%) skewX(-14deg);
        opacity: 0;
    }
}

@keyframes sparkFloat {
    0%,
    100% {
        opacity: 0;
        transform: translateY(14rpx) scale(0.5);
    }
    28%,
    58% {
        opacity: 0.95;
        transform: translateY(0) scale(1);
    }
    78% {
        opacity: 0;
        transform: translateY(-14rpx) scale(0.7);
    }
}

@keyframes sealSpin {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
}

@keyframes sealPulse {
    0% {
        opacity: 0.72;
        transform: scale(0.92);
    }
    70%,
    100% {
        opacity: 0;
        transform: scale(1.18);
    }
}

@keyframes powerPulse {
    0%,
    100% {
        opacity: 0.82;
        transform: scale(1);
    }
    50% {
        opacity: 1;
        transform: scale(1.14);
    }
}
</style>
