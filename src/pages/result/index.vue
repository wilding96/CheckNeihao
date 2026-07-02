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
                        [combo?.theme?.cls ?? '']: true,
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
                        <view class="fw-track-bar"></view>
                    </view>
                    <text class="fw-meta">{{ fwMetaText }}</text>
                </view>
            </view>

            <!-- 判词卡片 -->
            <view
                v-if="clearingPhase === 'idle'"
                class="rs-verdict"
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

            <!-- 治愈海报区 — 完结撒花 -->
            <view
                v-if="clearingPhase === 'healing' && combo"
                class="rs-healing"
                @touchstart.stop.prevent
                @touchmove.stop.prevent
                @touchend.stop.prevent
            >
                <ReleasePoster
                    :cat-variant="Number(combo.cat.id.slice(1))"
                    :message="combo.msg"
                    :foot-note="combo.foot"
                    :err-text="combo.theme.err"
                    :confetti-theme="combo.theme.id"
                />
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
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import sceneList from "@/data/questions.json";
import { useRelease } from "@/composables/use-release";
import type { ReleaseTheme } from "@/data/release-themes";
import ReleasePoster from "@/components/release-poster.vue";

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

const { combo, randomize } = useRelease();

// 用于模板中直接读取的当前主题，避免 undefined 时的 ?. 链过长
const currentTheme = computed<ReleaseTheme | null>(() => combo.value?.theme ?? null);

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

    // 随机组合主题 / 猫 / 文案 / 脚注
    randomize();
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

const shareSceneName = computed(() => activeScene.value?.name ?? "精神内耗");

onShareAppMessage(() => ({
    title: `${shareSceneName.value} · 我的内耗检测结果：${displayScore.value}%`,
    path: "/pages/home/index",
}));

onShareTimeline(() => ({
    title: `${shareSceneName.value} · 我的内耗检测结果：${displayScore.value}%`,
}));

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
        return "你的大脑在免费替所有人跑马拉松。良心闹钟震到整栋楼都听得见了。建议立即关机——停止免费赠送你的注意力和脑力，把精力还给唯一值得的人：你自己。";
    if (s >= 40)
        return '间歇性替全人类操心，偶尔也能对自己说"关我什么事"。就差最后一步——彻底卸载那个名叫"不好意思拒绝"的出厂预装软件。方向是对的。';
    return '你已经摸到了成年人最舒适的生存状态——不替别人动脑子，只做自己该做的，下班心无挂碍。不要觉得这是不上进。这叫活得明白。';
});

const healingText = computed(() => {
    return (
        activeScene.value?.healing ??
        "去你的完美主义。今天多摸鱼十分钟，是你应得的系统红利。及格就行，真的。"
    );
});

const fwMetaText = computed(() => {
    const t = currentTheme.value;
    if (firewallPressing.value && t) {
        const s = firewallStage.value;
        if (s >= 1 && s <= 3) return t.fwHint[s - 1];
    }
    return t?.meta ?? "☁ 长按释放紧绷的思绪";
});

const fwLabelText = computed(() => {
    const t = currentTheme.value;
    if (firewallPressing.value) {
        if (firewallStage.value === 1) return "蓄力中 · 一阶";
        if (firewallStage.value === 2) return "蓄力中 · 二阶";
        return "即将爆发!";
    }
    return t?.title ?? "✦ 内耗释放器";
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
    transition: background 0.3s, border-color 0.3s, box-shadow 0.2s;
}
.fw-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

/* Theme variants */
.fw-theme-terminal .fw-label { font-family: 'Courier New', 'Consolas', monospace; letter-spacing: 0; }
.fw-theme-terminal .fw-meta { color: #4a4; font-family: 'Courier New', 'Consolas', monospace; }
.fw-theme-terminal.fw-stage-3 .fw-label { color: #0f0; }

.fw-theme-recycle .fw-meta { color: #8a8a8a; }

.fw-theme-quantum .fw-label::after { content: " ⚛️"; font-size: 14px; }
.fw-theme-quantum .fw-meta { font-family: Georgia, serif; font-style: italic; color: #8a8a8a; }
.fw-theme-quantum.fw-stage-3 .fw-label::after { animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.fw-theme-loading .fw-track { height: 16rpx; border-color: transparent; background: linear-gradient(90deg, #ddd, #f0efea, #ddd); background-size: 200%; animation: loadBg 1.5s linear infinite; }
@keyframes loadBg { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.fw-theme-loading .fw-label { font-family: 'Courier New', 'Consolas', monospace; }

.fw-theme-battery .fw-label::before { content: "🔋 "; font-size: 14px; }
.fw-theme-battery .fw-track { height: 28rpx; border-radius: 4rpx; border: 2rpx solid #1a1a1a; background: linear-gradient(90deg, #1a1a1a, #1a1a1a, #f0efea); }
.fw-theme-battery .fw-track-bar { background: #d34b36; }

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
.fw-meta {
    font-size: 20rpx;
    color: #bbb;
    text-align: center;
    letter-spacing: 2rpx;
    font-weight: 500;
    margin-top: 12rpx;
    transition: color 0.3s;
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
}/* 治愈文本区 */
.rs-healing {
    display: flex;
    flex-direction: column;
    animation: healFadeIn 0.8s ease 0.1s both;
    position: relative;
    margin-bottom: 36rpx;
    width: 100%;
}
@keyframes healFadeIn {
    from { opacity: 0; transform: translateY(24rpx); }
    to { opacity: 1; transform: translateY(0); }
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








