<template>
    <view class="gq-container">
        <view class="result-area animate-fade">
            <!-- 顶部冷淡标签 -->
            <view class="rs-header">
                <text class="rs-header-left">检测结果</text>
                <text class="rs-header-right">// 仅供参考 · 别太当真</text>
            </view>

            <!-- 分数中央大区 -->
            <view class="rs-score-zone" :class="scoreMoodClass">
                <text class="rs-score-num">{{ displayScore }}</text>
                <text class="rs-score-unit">%</text>
                <text class="rs-score-label">{{ scoreLabel }}</text>
            </view>

                        <!-- ★ 内耗释放器 — 长按蓄力 -->
            <view
                v-if="hasPickedAnyA && clearingPhase === 'idle'"
                class="fw-zone"
            >
                <view
                    class="fw-card"
                    :class="{
                        'fw-stage-1': firewallPressing && firewallStage === 1,
                        'fw-stage-2': firewallPressing && firewallStage === 2,
                        'fw-stage-3': firewallPressing && firewallStage === 3,
                    }"
                    @touchstart.prevent="onFirewallTouchStart"
                    @touchmove.prevent
                    @touchend.prevent="onFirewallTouchEnd"
                    @touchcancel.prevent="onFirewallTouchEnd"
                >
                    <view class="fw-dots">
                        <view class="fw-dot" :class="{ 'is-lit': firewallStage >= 1 }"></view>
                        <view class="fw-dot" :class="{ 'is-lit': firewallStage >= 2 }"></view>
                        <view class="fw-dot" :class="{ 'is-lit': firewallStage >= 3 }"></view>
                    </view>
                    <text class="fw-label">{{ fwLabelText }}</text>
                    <view class="fw-track">
                        <view
                            class="fw-track-bar"
                            :class="'fw-bar-s' + firewallStage"
                        ></view>
                    </view>
                </view>
            </view>

            <!-- 判词卡片 -->
            <view
                v-if="clearingPhase === 'idle'"
                class="rs-verdict"
                :class="{ 'is-dissolving': clearingPhase === 'shattering' }"
            >
                <text class="rs-verdict-title">{{ verdictTitle }}</text>
                <text class="rs-verdict-text">{{ verdictDesc }}</text>
            </view>

            <!-- 判词消散过渡层 -->
            <view
                v-if="clearingPhase === 'shattering'"
                class="rs-verdict rs-verdict-dissolve"
            >
                <text class="rs-verdict-title">{{ verdictTitle }}</text>
                <text class="rs-verdict-text">{{ verdictDesc }}</text>
            </view>

            <!-- 治愈文本区 — 完结撒花 -->
            <view
                v-if="clearingPhase === 'healing'"
                class="rs-healing"
                @touchstart.stop.prevent
                @touchmove.stop.prevent
                @touchend.stop.prevent
            >
                <view class="confetti-layer">
                    <text class="confetti-p p-1">🎉</text>
                    <text class="confetti-p p-2">✨</text>
                    <text class="confetti-p p-3">🌸</text>
                    <text class="confetti-p p-4">🎊</text>
                    <text class="confetti-p p-5">💫</text>
                    <text class="confetti-p p-6">🌟</text>
                    <text class="confetti-p p-7">🎀</text>
                    <text class="confetti-p p-8">🎈</text>
                    <text class="confetti-p p-9">🌺</text>
                    <text class="confetti-p p-10">🕊</text>
                    <text class="confetti-p p-11">🌼</text>
                    <text class="confetti-p p-12">✨</text>
                    <text class="confetti-p p-13">🎉</text>
                    <text class="confetti-p p-14">🌸</text>
                    <text class="confetti-p p-15">🎊</text>
                    <text class="confetti-p p-16">💫</text>
                </view>
                <text class="rs-healing-text">{{ healingText }}</text>
                <view class="rs-healing-divider"></view>
                <text class="rs-healing-hint">长按保存 · 截图分享给朋友</text>
            </view><!-- 底部操作 -->
            <view class="rs-footer">
                <view class="rs-btn rs-btn-back" @click="backToHome"
                    >← 重新选择场景</view
                >
                <view class="rs-btn rs-btn-retry" @click="retryScene"
                    >再测一次</view
                >
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import sceneList from "@/data/questions.json";

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    questions: any[];
    verdicts: { high: string; mid: string; low: string };
    healing: string;
}

type ClearingPhase = "idle" | "shattering" | "healing";

// ===== 状态 =====
const activeSceneId = ref("");
const totalScore = ref(0);

const firewallPressing = ref(false);
const firewallDone = ref(false);
const firewallStage = ref(0);
const firewallTimer = ref<ReturnType<typeof setTimeout> | null>(null);
const stage1Timer = ref<ReturnType<typeof setTimeout> | null>(null);
const stage2Timer = ref<ReturnType<typeof setTimeout> | null>(null);
const clearingPhase = ref<ClearingPhase>("idle");

// 读取数据
onLoad(() => {
    // 先从 storage 读取结果
    const saved = uni.getStorageSync("quizResult");
    if (saved) {
        activeSceneId.value = saved.sceneId || "";
        totalScore.value = saved.totalScore || 0;
        // 用完清除，避免下次还读到
        uni.removeStorageSync("quizResult");
    }

    // 重置防火墙状态
    firewallDone.value = false;
    firewallPressing.value = false;
    firewallStage.value = 0;
    clearingPhase.value = "idle";
});

// ===== 计算属性 =====
const activeScene = computed(() =>
    (sceneList as Scene[]).find((s) => s.id === activeSceneId.value),
);

const questionsLen = computed(() => activeScene.value?.questions?.length ?? 0);

const sceneScore = computed(() => {
    const len = questionsLen.value;
    if (len === 0) return 0;
    const totalMax = len * 30;
    return Math.round((totalScore.value / totalMax) * 100);
});

const displayScore = computed(() => {
    if (firewallDone.value) return 0;
    return sceneScore.value;
});

const scoreMoodClass = computed(() => {
    const s = displayScore.value;
    if (s <= 33) return "score-faded";
    if (s <= 66) return "score-neon";
    return "score-fever";
});

const scoreLabel = computed(() => {
    const s = displayScore.value;
    if (s <= 33) return "内耗 · 低";
    if (s <= 66) return "内耗 · 中";
    return "内耗 · 高";
});

const hasPickedAnyA = computed(() => totalScore.value > 0);

const verdictTitle = computed(() => {
    const s = sceneScore.value;
    const v = activeScene.value?.verdicts;
    if (!v) return "「检测完成」";
    if (s >= 70) return v.high;
    if (s >= 40) return v.mid;
    return v.low;
});

const verdictDesc = computed(() => {
    const s = sceneScore.value;
    if (s >= 70)
        return "你的大脑在免费替所有人跑马拉松。良心的闹钟已经震到整栋楼都听得见了。建议立即执行一次系统性心理断电——停止免费赠送你的注意力和脑力，关掉那些根本不属于你的警报器，把精力还给唯一值得的人：你自己。";
    if (s >= 40)
        return '你间歇性地替全人类操心，但偶尔也能清醒地对自己说"关我什么事"。还需要多刷几遍认知，才能彻底卸载那个名叫"不好意思拒绝"的出厂预装软件。你已经在路上了——方向是对的。';
    return '身体已经很诚实地执行了午休摆烂策略，脑子里的焦虑闹钟也懒得响了。你已经摸到了成年人最舒适的生存状态——不替别人动脑子，只做自己该做的，下班心无挂碍。这很难得。不要觉得这是"不上进"，这叫活得明白。';
});

const healingText = computed(() => {
    return (
        activeScene.value?.healing ??
        "去你的完美主义。今天多摸鱼十分钟，是你应得的系统红利。及格就行，真的。"
    );
});

const fwStageText = computed(() => {
    if (!firewallPressing.value && firewallStage.value === 0)
        return "☁ 长按释放紧绷的思绪";
    if (firewallStage.value === 1) return "○ 扫描思绪气泡中...";
    if (firewallStage.value === 2) return "◎ 释放紧绷神经...";
    return "● 即将清空 · 保持按压!";
});

const fwLabelText = computed(() => {
    if (!firewallPressing.value) return "✦ 内耗释放器";
    if (firewallStage.value === 1) return "✦ 蓄力中 · 一阶";
    if (firewallStage.value === 2) return "✦ 蓄力中 · 二阶";
    return "✦ 即将爆发!";
});
// ===== 导航 =====
const backToHome = () => {
    uni.reLaunch({ url: "/pages/home/index" });
};

const retryScene = () => {
    const id = activeSceneId.value;
    uni.reLaunch({ url: "/pages/quiz/index?sceneId=" + id });
};

// ===== 防火墙长按 =====
const onFirewallTouchStart = () => {
    if (firewallDone.value) return;
    firewallPressing.value = true;
    firewallStage.value = 1;

    stage1Timer.value = setTimeout(() => {
        firewallStage.value = 2;
    }, 700);

    stage2Timer.value = setTimeout(() => {
        firewallStage.value = 3;
    }, 1400);

    firewallTimer.value = setTimeout(() => {
        firewallPressing.value = false;
        firewallStage.value = 0;
        firewallDone.value = true;
        clearingPhase.value = "shattering";
        setTimeout(() => {
            clearingPhase.value = "healing";
        }, 500);
    }, 2000);
};

const onFirewallTouchEnd = () => {
    if (firewallDone.value) return;
    firewallPressing.value = false;
    firewallStage.value = 0;
    if (firewallTimer.value) {
        clearTimeout(firewallTimer.value);
        firewallTimer.value = null;
    }
    if (stage1Timer.value) {
        clearTimeout(stage1Timer.value);
        stage1Timer.value = null;
    }
    if (stage2Timer.value) {
        clearTimeout(stage2Timer.value);
        stage2Timer.value = null;
    }
};
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
/* ========================================
   结果页样式
   ======================================== */
.gq-container {
    padding: 40rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.result-area {
    display: flex;
    flex-direction: column;
    padding-top: 20rpx;
}

/* 顶部冷淡标签 */
.rs-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 48rpx;
}
.rs-header-left {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 5rpx;
    color: #888;
}
.rs-header-right {
    font-size: 20rpx;
    font-weight: 500;
    color: #bbb;
    letter-spacing: 2rpx;
}

/* 分数中央大区 */
.rs-score-zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 56rpx 40rpx 44rpx;
    margin-bottom: 40rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    position: relative;
    overflow: hidden;
}

.rs-score-zone.score-faded {
    background: linear-gradient(135deg, #e4e3df, #f0efe9);
}
.rs-score-zone.score-faded .rs-score-num,
.rs-score-zone.score-faded .rs-score-unit,
.rs-score-zone.score-faded .rs-score-label {
    color: #6a6a6a;
    letter-spacing: 6rpx;
}

.rs-score-zone.score-neon {
    background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a);
    animation: neonBreathe 8s ease-in-out infinite;
}
.rs-score-zone.score-neon .rs-score-num {
    color: #c8c0ff;
    text-shadow: 3rpx 0 0 #ff00cc, -3rpx 0 0 #0066ff;
}
.rs-score-zone.score-neon .rs-score-unit,
.rs-score-zone.score-neon .rs-score-label {
    color: #9999cc;
}
@keyframes neonBreathe {
    0%, 100% { background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a); }
    50% { background: linear-gradient(180deg, #12122e, #220a40, #480a30); }
}

.rs-score-zone.score-fever {
    background: radial-gradient(ellipse at center, #5a1608 0%, #3a0e05 40%, #0a0100 100%);
    animation: feverShake 0.15s ease infinite alternate;
}
@keyframes feverShake {
    0% { transform: translate(0, 0); }
    20% { transform: translate(-2rpx, 1rpx); }
    40% { transform: translate(2rpx, -1rpx); }
    60% { transform: translate(-1rpx, -1rpx); }
    80% { transform: translate(1rpx, 1rpx); }
    100% { transform: translate(0, 0); }
}
.rs-score-zone.score-fever .rs-score-num {
    color: #ff9980;
    text-shadow: 4rpx 4rpx 0 rgba(255, 30, 0, 0.4), -2rpx -2rpx 0 rgba(255, 60, 0, 0.3);
}
.rs-score-zone.score-fever .rs-score-unit,
.rs-score-zone.score-fever .rs-score-label {
    color: #cc6a5a;
}
.rs-score-num {
    font-size: 120rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -4rpx;
}
.rs-score-unit {
    font-size: 32rpx;
    font-weight: 700;
    margin-top: 4rpx;
}
.rs-score-label {
    font-size: 22rpx;
    font-weight: 500;
    margin-top: 20rpx;
    letter-spacing: 3rpx;
}

/* 判词卡片 */
.rs-verdict {
    background: #1a1a1a;
    padding: 44rpx 40rpx;
    margin-bottom: 36rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}
.rs-verdict-title {
    font-size: 28rpx;
    font-weight: 700;
    color: #f9f8f6;
    display: block;
    margin-bottom: 20rpx;
    text-align: center;
    letter-spacing: 2rpx;
}
.rs-verdict-text {
    font-size: 24rpx;
    line-height: 1.9;
    color: #aaa;
    text-align: justify;
    font-weight: 500;
}

/* 判词消散动效 */
.rs-verdict-dissolve {
    animation: verdictDissolve 0.5s ease forwards;
}
@keyframes verdictDissolve {
    0% { opacity: 1; filter: blur(0); transform: translateY(0) scale(1); }
    30% { opacity: 0.7; filter: blur(2rpx); }
    60% { opacity: 0.3; filter: blur(6rpx); transform: translateY(8rpx) scale(0.98); }
    100% { opacity: 0; filter: blur(12rpx); transform: translateY(16rpx) scale(0.94); }
}

/* ★ 内耗释放器 — 长按蓄力 */
.fw-zone {
    margin-bottom: 28rpx;
}
.fw-card {
    background: #ffffff;
    border: 2rpx solid #1a1a1a;
    padding: 28rpx 36rpx;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
    position: relative;
    overflow: hidden;
    transition: background 0.2s;
}
.fw-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

/* Charge dots — game-style stage indicator */
.fw-dots {
    display: flex;
    gap: 10rpx;
    margin-bottom: 18rpx;
    justify-content: center;
}
.fw-dot {
    width: 14rpx;
    height: 14rpx;
    border: 2rpx solid #1a1a1a;
    background: #f9f8f6;
    transition: all 0.35s ease;
    flex-shrink: 0;
}
.fw-dot.is-lit { background: #1a1a1a; }

/* Stage-specific dot animations */
.fw-stage-1 .fw-dot.d2 { }
.fw-stage-1 .fw-dot.d3 { }

.fw-stage-2 .fw-dot.is-lit { }

.fw-stage-3 .fw-dot.is-lit {
    animation: dotPulse 0.5s ease infinite alternate;
}
@keyframes dotPulse {
    from { opacity: 0.6; transform: scale(0.8); }
    to { opacity: 1; transform: scale(1.1); }
}

.fw-label {
    font-size: 26rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 4rpx;
    display: block;
    margin-bottom: 20rpx;
    text-align: center;
}
.fw-stage-1 .fw-label { letter-spacing: 6rpx; }
.fw-stage-2 .fw-label { letter-spacing: 8rpx; }
.fw-stage-3 .fw-label {
    letter-spacing: 10rpx;
    animation: labelBreathe 0.6s ease infinite alternate;
}
@keyframes labelBreathe {
    from { opacity: 0.7; }
    to { opacity: 1; }
}

/* Progress track */
.fw-track {
    height: 16rpx;
    background: #f0efea;
    border: 2rpx solid #1a1a1a;
    overflow: hidden;
}
.fw-track-bar {
    height: 100%;
    width: 100%;
    background: #1a1a1a;
    transform-origin: right center;
    transition: none;
}
/* Stage 1 — smooth drain */
.fw-stage-1 {
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
}
.fw-stage-1 .fw-track-bar {
    animation: barDrain1 0.7s ease forwards;
}
@keyframes barDrain1 {
    from { transform: scaleX(1); }
    to { transform: scaleX(0.7); }
}

/* Stage 2 — faster drain + card shift */
.fw-stage-2 {
    background: #f5f4f0;
}
.fw-stage-2 .fw-track-bar {
    animation: barDrain2 0.35s ease forwards;
    transform: scaleX(0.7);
}
@keyframes barDrain2 {
    from { transform: scaleX(0.7); }
    to { transform: scaleX(0.4); }
}

/* Stage 3 — intense, pulsing */
.fw-stage-3 {
    background: #1a1a1a;
    animation: cardQuake 0.5s ease infinite alternate;
}
@keyframes cardQuake {
    from { transform: translate(0, 0); box-shadow: 6rpx 6rpx 0 #1a1a1a; }
    to { transform: translate(1rpx, 1rpx); box-shadow: 4rpx 4rpx 0 #1a1a1a; }
}
.fw-stage-3 .fw-label { color: #f9f8f6; }
.fw-stage-3 .fw-dot { border-color: #f9f8f6; }
.fw-stage-3 .fw-dot.is-lit { background: #f9f8f6; }
.fw-stage-3 .fw-track {
    background: #333;
    border-color: #f9f8f6;
}
.fw-stage-3 .fw-track-bar {
    background: #f9f8f6;
    animation: barDrain3 0.4s ease forwards;
    transform: scaleX(0.4);
}
@keyframes barDrain3 {
    from { transform: scaleX(0.4); }
    to { transform: scaleX(0.1); }
}/* 治愈文本区 — 完结撒花 */
.rs-healing {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 80rpx 40rpx 60rpx;
    animation: healFadeIn 0.8s ease 0.1s both;
    position: relative;
    overflow: visible;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    margin-bottom: 36rpx;
    background: #ffffff;
}
@keyframes healFadeIn {
    from { opacity: 0; transform: translateY(24rpx); }
    to { opacity: 1; transform: translateY(0); }
}

/* Confetti burst — 完结撒花 */
.confetti-layer {
    position: absolute;
    top: 0;
    left: 50%;
    width: 0;
    height: 0;
    pointer-events: none;
    z-index: 5;
}
.confetti-p {
    position: absolute;
    opacity: 0;
    z-index: 5;
}
.p-1 { font-size: 44rpx; animation: bloomL 2.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0s; left: -10rpx; }
.p-2 { font-size: 36rpx; animation: bloomR 2.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.06s; left: 10rpx; }
.p-3 { font-size: 48rpx; animation: bloomC 2.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.1s; left: -5rpx; }
.p-4 { font-size: 40rpx; animation: bloomL 3s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.12s; left: -20rpx; }
.p-5 { font-size: 32rpx; animation: bloomR 2.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.18s; left: 25rpx; }
.p-6 { font-size: 44rpx; animation: bloomC 2.2s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.04s; left: 0rpx; }
.p-7 { font-size: 36rpx; animation: bloomL 2.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.2s; left: -30rpx; }
.p-8 { font-size: 40rpx; animation: bloomR 2.2s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.08s; left: 35rpx; }
.p-9 { font-size: 48rpx; animation: bloomC 3s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.15s; left: -15rpx; }
.p-10 { font-size: 34rpx; animation: bloomL 2.2s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.25s; left: -40rpx; }
.p-11 { font-size: 38rpx; animation: bloomR 2.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.16s; left: 45rpx; }
.p-12 { font-size: 30rpx; animation: bloomC 2.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.22s; left: -8rpx; }
.p-13 { font-size: 42rpx; animation: bloomL 2.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.28s; left: -50rpx; }
.p-14 { font-size: 36rpx; animation: bloomR 3s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.3s; left: 55rpx; }
.p-15 { font-size: 44rpx; animation: bloomC 2.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.14s; left: 5rpx; }
.p-16 { font-size: 32rpx; animation: bloomL 2.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; animation-delay: 0.26s; left: -25rpx; }

@keyframes bloomL {
    0% { opacity: 0; transform: translate(0, 0) scale(0) rotate(0deg); }
    8% { opacity: 1; transform: translate(-20rpx, -40rpx) scale(1.8) rotate(30deg); }
    25% { opacity: 1; transform: translate(-60rpx, -120rpx) scale(1.4) rotate(140deg); }
    50% { opacity: 0.85; transform: translate(-120rpx, -220rpx) scale(1) rotate(300deg); }
    75% { opacity: 0.5; transform: translate(-180rpx, -300rpx) scale(0.6) rotate(440deg); }
    100% { opacity: 0; transform: translate(-240rpx, -360rpx) scale(0.1) rotate(580deg); }
}
@keyframes bloomR {
    0% { opacity: 0; transform: translate(0, 0) scale(0) rotate(0deg); }
    8% { opacity: 1; transform: translate(20rpx, -40rpx) scale(1.8) rotate(-30deg); }
    25% { opacity: 1; transform: translate(60rpx, -120rpx) scale(1.4) rotate(-140deg); }
    50% { opacity: 0.85; transform: translate(120rpx, -220rpx) scale(1) rotate(-300deg); }
    75% { opacity: 0.5; transform: translate(180rpx, -300rpx) scale(0.6) rotate(-440deg); }
    100% { opacity: 0; transform: translate(240rpx, -360rpx) scale(0.1) rotate(-580deg); }
}
@keyframes bloomC {
    0% { opacity: 0; transform: translate(0, 0) scale(0) rotate(0deg); }
    8% { opacity: 1; transform: translate(0, -60rpx) scale(2) rotate(20deg); }
    25% { opacity: 1; transform: translate(-10rpx, -160rpx) scale(1.5) rotate(100deg); }
    50% { opacity: 0.85; transform: translate(-5rpx, -260rpx) scale(1) rotate(220deg); }
    75% { opacity: 0.5; transform: translate(0, -340rpx) scale(0.5) rotate(360deg); }
    100% { opacity: 0; transform: translate(-10rpx, -400rpx) scale(0.1) rotate(500deg); }
}

.rs-healing-text {
    font-size: 32rpx;
    font-weight: 700;
    color: #1a1a1a;
    line-height: 2;
    text-align: center;
    white-space: pre-line;
    position: relative;
    z-index: 3;
}
.rs-healing-divider {
    width: 48rpx;
    height: 2rpx;
    background: #1a1a1a;
    margin: 48rpx 0 28rpx;
    opacity: 0.12;
    position: relative;
    z-index: 3;
}
.rs-healing-hint {
    font-size: 20rpx;
    color: #bbb;
    font-weight: 500;
    text-align: center;
    letter-spacing: 1rpx;
    position: relative;
    z-index: 3;
}
/* 底部 */
.rs-footer {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
    margin-top: 40rpx;
    padding-bottom: 40rpx;
}
.rs-btn {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 28rpx;
    font-size: 26rpx;
    font-weight: 700;
}
.rs-btn-back {
    background: #1a1a1a;
    color: #f9f8f6;
    letter-spacing: 2rpx;
}
.rs-btn-back:active { opacity: 0.7; }
.rs-btn-retry {
    background: transparent;
    color: #999;
    border: 2rpx solid transparent;
}
.rs-btn-retry:active { opacity: 0.5; }

/* ===== 通用动效 ===== */
.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>








