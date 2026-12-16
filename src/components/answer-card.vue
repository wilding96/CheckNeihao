<template>
    <view class="ac-root">
        <!-- 题干区 -->
        <view class="ac-question-zone">
            <text class="ac-deco-quote">"</text>
            <text class="ac-question-text">{{ question.title }}<text v-if="clickAttempt === 1" class="ac-retap-badge">再点一次</text></text>
        </view>

        <!-- 选项卡片 -->
        <view
            class="ac-options"
            :class="clickAttempt === 1 && currentTrick === 3 ? 'trick-swap' : ''"
        >
            <view
                v-for="(opt, idx) in question.options"
                :key="opt.letter"
                class="ac-option"
                :class="[
                    selectedOptionIndex === idx ? 'is-selected' : '',
                    idx === 0 && clickAttempt === 1 && currentTrick === 1 ? 'trick-dangle' : '',
                    idx === 0 && clickAttempt === 1 && currentTrick === 2 ? 'trick-soul' : '',
                    idx === 0 && clickAttempt === 1 && currentTrick === 4 ? 'trick-loading' : '',
                    idx === 0 && clickAttempt === 1 && currentTrick === 5 ? 'trick-flick' : '',
                    idx === 0 && clickAttempt === 1 && currentTrick === 6 ? 'trick-dodge' : '',
                    idx === 0 && clickAttempt === 1 && currentTrick === 7 ? 'trick-shake' : '',
                    idx === 0 && clickAttempt === 1 && currentTrick === 8 ? 'trick-tremble' : '',
                    clickAttempt === 1 && currentTrick === 0 ? 'opt-pulse' : '',
                    idx === 0 && clickAttempt === 1 && (currentTrick <= 2 || currentTrick >= 5) ? 'shadow-red' : '',
                ]"
                @click="$emit('option-click', idx, opt)"
            >
                <text class="ac-opt-letter">{{ opt.letter }}</text>
                <text class="ac-opt-text">{{ opt.label }}</text>
            </view>
        </view>

        <!-- 释放粒子 -->
        <view v-if="particles.length" class="ac-particle-layer">
            <text
                v-for="(p, i) in particles"
                :key="i"
                class="ac-particle"
                :class="'ac-p' + ((i % 9) + 1)"
                :style="{
                    left: p.left + '%',
                    animationDelay: p.delay + 's',
                    '--drift': p.drift + 'px',
                    '--rot': p.rotate + 'deg',
                    fontSize: p.size + 'rpx',
                    color: p.color,
                    textShadow: '0 0 8rpx ' + p.color,
                }"
            >{{ p.char }}</text>
        </view>

        <!-- 情绪反馈条 -->
        <view v-if="systemFeedback" class="ac-feedback" :class="feedbackEmotionClass">
            <view class="ac-fb-body">
                <text class="ac-fb-text">{{ systemFeedback }}</text>
            </view>
        </view>

        <!-- 今日陪答员：只随答题状态反馈，不增加额外操作 -->
        <view class="ac-companion" aria-hidden="true">
            <text class="ac-companion-tip">{{ companionTip }}</text>
            <PetMascot
                :visual="petTeam.lead.visual"
                variant="companion"
                :size="68"
                :action="companionAction"
            />
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Particle } from "@/composables/use-answer-interaction";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import type { PetAction } from "@/data/desktop-pets";
import PetMascot from "@/components/pet-mascot.vue";

interface AnswerOption {
    letter: string;
    label: string;
    score: number;
    feedback: string;
}

const props = defineProps<{
    question: { title: string; options: AnswerOption[] };
    selectedOptionIndex: number | null;
    clickAttempt: number;
    currentTrick: number;
    systemFeedback: string;
    feedbackEmotionClass: string;
    particles: Particle[];
}>();

defineEmits<{
    (e: "option-click", idx: number, opt: AnswerOption): void;
}>();

const petTeam = getDailyPetTeam();

const companionAction = computed<PetAction>(() => {
    if (props.clickAttempt === 1 && props.currentTrick > 0) return "shy";
    if (props.selectedOptionIndex === 0) return "sleep";
    if (props.selectedOptionIndex !== null) return "happy";
    return "idle";
});

const companionTip = computed(() => {
    if (props.clickAttempt === 1 && props.currentTrick > 0) {
        return "它替你愣了一下";
    }
    if (props.selectedOptionIndex === 0) return "先坐一会儿";
    if (props.selectedOptionIndex === 3) return "跳过也算答案";
    if (props.selectedOptionIndex !== null) return "这题记下了";
    return "今日陪答员";
});
</script>

<style scoped>
/* ========================================
   答题交互区（quiz / daily 共用）
   ======================================== */

/* 根容器：保持 static，让粒子层沿用页面原定位上下文 */
.ac-root {
    position: static;
}

/* 题干区 */
.ac-question-zone {
    position: relative;
    margin-bottom: 48rpx;
    padding: 0;
}
.ac-deco-quote {
    position: absolute;
    left: -12rpx;
    top: -36rpx;
    font-size: 160rpx;
    color: #1a1a1a;
    opacity: 0.03;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1;
    pointer-events: none;
}
.ac-question-text {
    font-size: 36rpx;
    font-weight: 700;
    line-height: 1.75;
    color: #1a1a1a;
}

/* 选项卡片 */
.ac-options {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
}

.ac-option {
    background-color: #ffffff;
    border: 2rpx solid #1a1a1a;
    padding: 36rpx 36rpx;
    display: flex;
    align-items: flex-start;
    gap: 24rpx;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
    transition:
        transform 0.15s ease,
        box-shadow 0.15s ease;
    will-change: transform, box-shadow;
    position: relative;
}
.ac-option:active {
    transform: translate(4rpx, 4rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.ac-option.is-selected {
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    border-left: 8rpx solid #1a1a1a;
    padding-left: 28rpx;
    background-color: #f5f4f0;
}
.ac-option.is-selected .ac-opt-letter {
    color: #1a1a1a;
    font-weight: 900;
}

.ac-option.shadow-red {
    box-shadow: 6rpx 6rpx 0 #ff3b30;
}

/* 选项 A 再点脉冲（放在整蛊动效之前：同优先级下整蛊特效优先展示） */
.ac-option.opt-pulse {
    animation: acOptPulse 1s ease-in-out infinite;
}
@keyframes acOptPulse {
    0%,
    100% {
        box-shadow: 4rpx 4rpx 0 #1a1a1a;
        transform: scale(1);
    }
    50% {
        box-shadow: 6rpx 6rpx 0 #1a1a1a;
        transform: scale(1.015);
    }
}

/* ==== 整蛊动效 ==== */
.ac-option.trick-dangle {
    transform-origin: left bottom;
    animation: acDangleFall 0.8s ease forwards;
}
@keyframes acDangleFall {
    0% { transform: rotate(0deg); }
    20% { transform: rotate(-32deg); }
    40% { transform: rotate(-40deg); }
    55% { transform: rotate(-34deg); }
    70% { transform: rotate(-39deg); }
    85% { transform: rotate(-36deg); }
    100% { transform: rotate(-37deg); }
}

.ac-option.trick-soul {
    animation: acSoulFly 0.45s ease forwards;
}
@keyframes acSoulFly {
    0% { transform: translateY(0); }
    30% { transform: translateY(-100rpx); }
    50% { transform: translateY(-80rpx); }
    70% { transform: translateY(-88rpx); }
    100% { transform: translateY(-85rpx); }
}

.ac-options.trick-swap {
    flex-direction: column-reverse !important;
    transition: none;
}

.ac-option.trick-loading {
    overflow: hidden;
}
.ac-option.trick-loading::after {
    content: "";
    position: absolute;
    left: 0;
    bottom: 0;
    width: 99%;
    height: 8rpx;
    background: #ddd;
    border: 2rpx solid #1a1a1a;
    animation: acLoadStuck 2.6s steps(60) infinite;
}
@keyframes acLoadStuck {
    0% { width: 0%; background-color: #ddd; }
    25% { width: 60%; background-color: #ddd; }
    40% { width: 86%; background-color: #ffd4c4; }
    50% { width: 99%; background-color: #ffb3a0; }
    60% { width: 99.3%; background-color: #ff8a70; }
    70% { width: 99.1%; background-color: #ffb3a0; }
    80% { width: 99.5%; background-color: #ff5e3a; }
    85% { width: 99.8%; background-color: #ff3b30; }
    90% { width: 99.2%; background-color: #ff8a70; }
    95% { width: 99.6%; background-color: #ff5e3a; }
    100% { width: 99.4%; background-color: #ff3b30; }
}

.ac-option.trick-flick {
    animation: acFlickOut 0.55s cubic-bezier(0.2, 0.8, 0.3, 1) forwards;
}
@keyframes acFlickOut {
    /* 弹飞：小幅向右甩出并回弹，选项 A 至少 70% 留在屏内 */
    0% { transform: translateX(0); }
    25% { transform: translateX(150rpx) rotate(3deg); opacity: 0.92; }
    45% { transform: translateX(122rpx) rotate(2deg); }
    60% { transform: translateX(138rpx) rotate(2deg); }
    75% { transform: translateX(128rpx) rotate(1deg); }
    100% { transform: translateX(132rpx) rotate(1deg); opacity: 0.95; }
}

.ac-option.trick-dodge {
    animation: acDodgeCorner 0.5s ease forwards;
}
@keyframes acDodgeCorner {
    /* 缩角：小幅右滑并轻微缩小，只露一个角躲着 */
    0% { transform: translate(0, 0) scale(1); }
    30% { transform: translate(48rpx, 0) scale(0.97); }
    60% { transform: translate(104rpx, 0) scale(0.93); }
    100% { transform: translate(140rpx, 0) scale(0.9); }
}

.ac-option.trick-shake {
    animation: acShakePanic 0.55s ease forwards;
}
@keyframes acShakePanic {
    0% { transform: translateX(0); }
    10% { transform: translateX(-20rpx); }
    20% { transform: translateX(18rpx); }
    30% { transform: translateX(-16rpx); }
    40% { transform: translateX(14rpx); }
    50% { transform: translateX(-12rpx); }
    60% { transform: translateX(10rpx); }
    70% { transform: translateX(-8rpx); }
    80% { transform: translateX(6rpx); }
    90% { transform: translateX(-4rpx); }
    100% { transform: translateX(0); }
}

.ac-option.trick-tremble {
    animation: acTremble 0.6s ease forwards;
}
@keyframes acTremble {
    0% { transform: rotate(0deg) scale(1); }
    15% { transform: rotate(-4deg) scale(1.01); }
    30% { transform: rotate(4deg) scale(1.01); }
    45% { transform: rotate(-3deg) scale(1.005); }
    60% { transform: rotate(3deg) scale(1.005); }
    75% { transform: rotate(-2deg) scale(1); }
    90% { transform: rotate(2deg) scale(1); }
    100% { transform: rotate(0deg) scale(1); }
}

.ac-opt-letter {
    font-size: 28rpx;
    font-weight: 900;
    color: #ccc;
    line-height: 1.3;
    flex-shrink: 0;
    min-width: 40rpx;
}
.ac-opt-text {
    font-size: 28rpx;
    font-weight: 500;
    line-height: 1.75;
    color: #1a1a1a;
    flex: 1;
}

/* 情绪反馈条 */
.ac-feedback {
    position: relative;
    margin-top: 32rpx;
    background-color: #1a1a1a;
    display: flex;
    min-height: 80rpx;
    animation: acFbSlideUp 0.4s ease;
    overflow: hidden;
}

/* 情绪色渐变背景 + 呼吸光效 */
.ac-feedback.fb-fled {
    background: linear-gradient(135deg, #1a1a1a 0%, #3a1015 30%, #501820 50%, #3a1015 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: acFbSlideUp 0.4s ease, acFbBreatheFled 8s ease-in-out infinite;
}
.ac-feedback.fb-high {
    background: linear-gradient(135deg, #1a1a1a 0%, #3a1515 30%, #4a1a18 50%, #3a1515 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: acFbSlideUp 0.4s ease, acFbBreatheHigh 8s ease-in-out infinite;
}
.ac-feedback.fb-cool {
    background: linear-gradient(135deg, #1a1a1a 0%, #34281a 30%, #4a3820 50%, #34281a 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: acFbSlideUp 0.4s ease, acFbBreatheCool 8s ease-in-out infinite;
}
.ac-feedback.fb-clear {
    background: linear-gradient(135deg, #1a1a1a 0%, #1e3530 30%, #255548 50%, #1e3530 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: acFbSlideUp 0.4s ease, acFbBreatheClear 8s ease-in-out infinite;
}

@keyframes acFbSlideUp {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes acFbBreatheFled {
    0%, 100% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
}
@keyframes acFbBreatheHigh {
    0%, 100% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
}
@keyframes acFbBreatheCool {
    0%, 100% { background-position: 100% 50%; }
    50% { background-position: 0% 50%; }
}
@keyframes acFbBreatheClear {
    0%, 100% { background-position: 100% 50%; }
    50% { background-position: 0% 50%; }
}

/* 释放粒子 */
.ac-particle-layer {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 20;
    overflow: hidden;
}

.ac-particle {
    position: absolute;
    top: 55%;
    opacity: 0;
    line-height: 1;
    will-change: transform, opacity;
}

.ac-p1 { animation: acParticleUp1 1.2s ease-out forwards; }
.ac-p2 { animation: acParticleUp2 1.4s ease-out forwards; }
.ac-p3 { animation: acParticleUp3 1s ease-out forwards; }
.ac-p4 { animation: acParticleUp1 1.3s ease-out forwards; }
.ac-p5 { animation: acParticleUp2 1.1s ease-out forwards; }
.ac-p6 { animation: acParticleUp3 1.5s ease-out forwards; }
.ac-p7 { animation: acParticleUp1 1s ease-out forwards; }
.ac-p8 { animation: acParticleUp2 1.35s ease-out forwards; }
.ac-p9 { animation: acParticleUp3 1.15s ease-out forwards; }

@keyframes acParticleUp1 {
    0% { opacity: 0; transform: translate(0, 0) scale(0.3) rotate(var(--rot, 0deg)); }
    15% { opacity: 1; transform: translate(var(--drift, 0px), -40rpx) scale(1.2) rotate(calc(var(--rot, 0deg) + 30deg)); }
    50% { opacity: 0.7; transform: translate(calc(var(--drift, 0px) * 0.5), -120rpx) scale(0.9) rotate(calc(var(--rot, 0deg) + 15deg)); }
    100% { opacity: 0; transform: translate(calc(var(--drift, 0px) * 1.5), -260rpx) scale(0.3) rotate(calc(var(--rot, 0deg) + 60deg)); }
}
@keyframes acParticleUp2 {
    0% { opacity: 0; transform: translate(0, 0) scale(0.2) rotate(var(--rot, 0deg)); }
    20% { opacity: 0.9; transform: translate(var(--drift, 0px), -50rpx) scale(1.4) rotate(calc(var(--rot, 0deg) - 20deg)); }
    55% { opacity: 0.6; transform: translate(calc(var(--drift, 0px) * 0.7), -140rpx) scale(1) rotate(calc(var(--rot, 0deg) - 10deg)); }
    100% { opacity: 0; transform: translate(calc(var(--drift, 0px) * 1.3), -280rpx) scale(0.2) rotate(calc(var(--rot, 0deg) - 40deg)); }
}
@keyframes acParticleUp3 {
    0% { opacity: 0; transform: translate(0, 0) scale(0.4) rotate(var(--rot, 0deg)); }
    10% { opacity: 0.8; transform: translate(var(--drift, 0px), -30rpx) scale(1) rotate(calc(var(--rot, 0deg) + 10deg)); }
    45% { opacity: 0.8; transform: translate(calc(var(--drift, 0px) * 0.3), -100rpx) scale(0.7) rotate(calc(var(--rot, 0deg) + 5deg)); }
    100% { opacity: 0; transform: translate(calc(var(--drift, 0px) * 1.2), -240rpx) scale(0.1) rotate(calc(var(--rot, 0deg) + 30deg)); }
}

.ac-fb-body {
    padding: 28rpx 36rpx 28rpx 34rpx;
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex: 1;
    position: relative;
    z-index: 2;
}

.ac-fb-text {
    font-size: 24rpx;
    font-weight: 500;
    color: #d4d4d4;
    line-height: 1.8;
    letter-spacing: 0.5rpx;
}

.ac-companion {
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 10rpx;
    margin-top: 22rpx;
}

.ac-companion-tip {
    margin-bottom: 12rpx;
    padding: 6rpx 12rpx;
    border: 1rpx solid rgba(26, 26, 26, 0.16);
    border-radius: 999rpx;
    background: rgba(255, 255, 255, 0.62);
    color: #746e68;
    font-size: 17rpx;
    letter-spacing: 1rpx;
}

/* 题目末尾"再点一次"提示（内嵌题目文字流，随句子同行渲染） */
.ac-retap-badge {
    display: inline-block;
    margin-left: 12rpx;
    padding: 4rpx 18rpx;
    font-size: 22rpx;
    font-weight: 900;
    color: #f9f8f6;
    background: #cc4b37;
    border: 2rpx solid #1a1a1a;
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    letter-spacing: 2rpx;
    line-height: 1.5;
    vertical-align: middle;
    animation:
        acRetapBounce 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.2),
        acRetapBreathe 1.2s ease-in-out 0.4s infinite;
}
/* 整蛊触发瞬间先弹一次 scale(1.15)，随后回到轻微呼吸 */
@keyframes acRetapBounce {
    0% {
        transform: scale(0.6);
        opacity: 0.4;
    }
    45% {
        transform: scale(1.15);
        opacity: 1;
    }
    70% {
        transform: scale(0.96);
    }
    100% {
        transform: scale(1);
    }
}
@keyframes acRetapBreathe {
    0%,
    100% {
        transform: scale(1);
        opacity: 1;
    }
    50% {
        transform: scale(1.05);
        opacity: 0.9;
    }
}

/* 选项 A 再点脉冲（已移至整蛊动效之前，避免覆盖特效） */
</style>
