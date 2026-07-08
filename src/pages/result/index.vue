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

            <!-- 判词卡片（内嵌释放入口） -->
            <view
                v-if="hasPickedAnyA && clearingPhase === 'idle'"
                class="rs-verdict"
            >
                <text class="rs-verdict-title">{{ verdictTitle }}</text>
                <text v-if="personalDiagnosis" class="rs-verdict-diagnosis">{{
                    personalDiagnosis
                }}</text>
                <text class="rs-verdict-text">{{ verdictDesc }}</text>
            </view>

            <!-- ★ 释放按钮（位于判词下方，中心对齐卡片底部） -->
            <view
                v-if="hasPickedAnyA && clearingPhase === 'idle'"
                class="rs-release-trigger"
                @click="onVerdictTap"
            >
                <canvas
                    type="2d"
                    id="lightning-canvas"
                    class="rs-trigger-lightning"
                />
                <view class="rs-trigger-btn">
                    <view class="rs-trigger-ring rs-trigger-ring-outer"></view>
                    <view class="rs-trigger-ring rs-trigger-ring-inner"></view>
                    <view class="rs-trigger-icon"></view>
                </view>
                <text class="rs-trigger-hint">释放内耗</text>
            </view>

            <!-- ★ 内耗释放器（带入场动画） -->
            <view
                v-if="hasPickedAnyA && clearingPhase === 'releasing'"
                class="rs-release-stage"
            >
                <ReleaseMachine
                    :score="sceneScore"
                    @started="onReleaseStarted"
                    @cleared="onReleaseCleared"
                />
            </view>

            <!-- 判词消散过渡层 -->
            <view
                v-if="clearingPhase === 'shattering'"
                class="rs-verdict rs-verdict-dissolve"
            >
                <text class="rs-verdict-title">{{ verdictTitle }}</text>
                <text v-if="personalDiagnosis" class="rs-verdict-diagnosis">{{
                    personalDiagnosis
                }}</text>
                <text class="rs-verdict-text">{{ verdictDesc }}</text>
            </view>

            <!-- 治愈海报区 — 完结撒花 -->
            <view
                v-if="clearingPhase === 'healing' && combo"
                class="rs-healing"
            >
                <ReleasePoster
                    :message="combo.msg"
                    :confetti-theme="combo.theme.id"
                />
                <view class="rs-share-bar">
                    <text class="rs-share-bar-text"
                        >· · · · · · · · · · · · · · ·</text
                    >
                </view>
            </view>

            <!-- 底部操作 -->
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
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import sceneList from "@/data/questions.json";
import { useRelease } from "@/composables/use-release";
import ReleasePoster from "@/components/release-poster.vue";
import ReleaseMachine from "@/components/release-machine.vue";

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

type ClearingPhase = "idle" | "shattering" | "releasing" | "healing";

// ===== 状态 =====
const activeSceneId = ref("");
const totalScore = ref(0);
const answerHistory = ref<number[]>([]);
const shareScore = ref(0);
const clearingPhase = ref<ClearingPhase>("idle");

const { combo, randomize } = useRelease();

// 读取数据
onLoad(() => {
    const saved = uni.getStorageSync("quizResult");
    if (saved) {
        activeSceneId.value = saved.sceneId || "";
        totalScore.value = saved.totalScore || 0;
        answerHistory.value = saved.answerHistory ?? [];
        uni.removeStorageSync("quizResult");
    }
    clearingPhase.value = "idle";
    randomize();
    const curScene = (sceneList as Scene[]).find(
        (s) => s.id === activeSceneId.value,
    );
    const qLen = curScene?.questions?.length ?? 0;
    if (qLen > 0) {
        shareScore.value = Math.round((totalScore.value / (qLen * 30)) * 100);
    }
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

// 动画分数：释放时从当前值渐变到 0（用 setInterval 兼容小程序）
const animatedScore = ref(0);
let scoreTimer: ReturnType<typeof setInterval> | null = null;

const displayScore = computed(() => {
    if (clearingPhase.value === "idle") {
        if (scoreTimer !== null) {
            clearInterval(scoreTimer);
            scoreTimer = null;
        }
        animatedScore.value = sceneScore.value;
        return sceneScore.value;
    }
    return animatedScore.value;
});

const startScoreAnimation = () => {
    const from = sceneScore.value;
    const duration = 800;
    const start = Date.now();
    scoreTimer = setInterval(() => {
        const elapsed = Date.now() - start;
        const t = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        animatedScore.value = Math.round(from * (1 - eased));
        if (t >= 1) {
            animatedScore.value = 0;
            if (scoreTimer !== null) {
                clearInterval(scoreTimer);
                scoreTimer = null;
            }
        }
    }, 16);
};

onBeforeUnmount(() => {
    if (scoreTimer !== null) clearInterval(scoreTimer);
    if (lightningInterval) clearInterval(lightningInterval);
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
    title: `${shareSceneName.value} · 我的内耗检测结果：${shareScore.value}%`,
    path: "/pages/home/index",
}));

onShareTimeline(() => ({
    title: `${shareSceneName.value} · 我的内耗检测结果：${shareScore.value}%`,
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
    return "你已经摸到了成年人最舒适的生存状态——不替别人动脑子，只做自己该做的，下班心无挂碍。不要觉得这是不上进。这叫活得明白。";
});

const personalDiagnosis = computed(() => {
    const scene = activeScene.value;
    const history = answerHistory.value;
    if (!scene || !history || history.length === 0) return "";
    const aIndex = history.findIndex((idx) => idx === 0);
    if (aIndex === -1) return "";
    const q = scene.questions[aIndex];
    return q?.aDiagnosis ?? "";
});

const healingText = computed(() => {
    return (
        activeScene.value?.healing ??
        "去你的完美主义。今天多摸鱼十分钟，是你应得的系统红利。及格就行，真的。"
    );
});

// ===== 释放器回调 =====
const onVerdictTap = () => {
    clearingPhase.value = "shattering";
    setTimeout(() => {
        clearingPhase.value = "releasing";
    }, 350);
};

const onReleaseStarted = () => {
    startScoreAnimation();
};

const onReleaseCleared = () => {
    clearingPhase.value = "healing";
};

// ═══ 闪电画布特效（仿 btn.html） ═══
let lightningInterval: ReturnType<typeof setInterval> | null = null;

const setupLightning = () => {
    uni.createSelectorQuery()
        .select("#lightning-canvas")
        .fields({ node: true, size: true }, undefined as any)
        .exec((res: any) => {
            const data = res?.[0];
            if (!data || !data.node) return;

            const canvas = data.node;
            const ctx = canvas.getContext("2d");
            if (!ctx) return;

            const dpr = uni.getSystemInfoSync().devicePixelRatio || 1;
            const w = data.width || 300;
            const h = data.height || 300;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.scale(dpr, dpr);

            const cx = w / 2;
            const cy = h / 2;

            const drawLightning = () => {
                ctx.clearRect(0, 0, w, h);

                if (Math.random() > 0.15) return;

                const angle = Math.random() * Math.PI * 2;
                const startR = 60 + Math.random() * 10;
                const endR = 80 + Math.random() * 40;

                let x = cx + Math.cos(angle) * startR;
                let y = cy + Math.sin(angle) * startR;

                ctx.beginPath();
                ctx.moveTo(x, y);

                for (let i = 1; i <= 3; i++) {
                    const t = i / 3;
                    const curR = startR + (endR - startR) * t;
                    const curA = angle + (Math.random() - 0.5) * 0.4;
                    x = cx + Math.cos(curA) * curR;
                    y = cy + Math.sin(curA) * curR;
                    ctx.lineTo(x, y);
                }

                ctx.strokeStyle = "#b3f0ff";
                ctx.lineWidth = 1.5 + Math.random() * 2;
                ctx.shadowBlur = 10;
                ctx.shadowColor = "#00aaff";
                ctx.stroke();
            };

            lightningInterval = setInterval(drawLightning, 40);
        });
};

onMounted(() => {
    setTimeout(setupLightning, 200);
});

// ===== 导航 =====
const backToHome = () => {
    uni.reLaunch({ url: "/pages/home/index" });
};

const retryScene = () => {
    const id = activeSceneId.value;
    uni.reLaunch({ url: "/pages/quiz/index?sceneId=" + id });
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
    text-shadow:
        3rpx 0 0 #ff00cc,
        -3rpx 0 0 #0066ff;
}
.rs-score-zone.score-neon .rs-score-unit,
.rs-score-zone.score-neon .rs-score-label {
    color: #9999cc;
}
@keyframes neonBreathe {
    0%,
    100% {
        background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a);
    }
    50% {
        background: linear-gradient(180deg, #12122e, #220a40, #480a30);
    }
}

.rs-score-zone.score-fever {
    background: radial-gradient(
        ellipse at center,
        #5a1608 0%,
        #3a0e05 40%,
        #0a0100 100%
    );
    animation: feverShake 0.15s ease infinite alternate;
}
@keyframes feverShake {
    0% {
        transform: translate(0, 0);
    }
    20% {
        transform: translate(-2rpx, 1rpx);
    }
    40% {
        transform: translate(2rpx, -1rpx);
    }
    60% {
        transform: translate(-1rpx, -1rpx);
    }
    80% {
        transform: translate(1rpx, 1rpx);
    }
    100% {
        transform: translate(0, 0);
    }
}
.rs-score-zone.score-fever .rs-score-num {
    color: #ff9980;
    text-shadow:
        4rpx 4rpx 0 rgba(255, 30, 0, 0.4),
        -2rpx -2rpx 0 rgba(255, 60, 0, 0.3);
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
    padding: 44rpx 40rpx 140rpx 40rpx;
    margin-bottom: 110rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    position: relative;
    overflow: visible;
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

.rs-verdict-diagnosis {
    font-size: 24rpx;
    line-height: 1.8;
    color: #f0c040;
    display: block;
    margin-bottom: 24rpx;
    text-align: center;
    font-style: italic;
    padding: 16rpx 20rpx;
    border-left: 4rpx solid #f0c040;
    background: rgba(240, 192, 64, 0.06);
}

/* 判词消散动效 */
.rs-verdict-dissolve {
    animation: verdictDissolve 0.35s ease forwards;
}
@keyframes verdictDissolve {
    0% {
        opacity: 1;
        filter: blur(0);
        transform: translateY(0) scale(1);
    }
    40% {
        opacity: 0.7;
        filter: blur(2rpx);
    }
    100% {
        opacity: 0;
        filter: blur(10rpx);
        transform: translateY(12rpx) scale(0.96);
    }
}

/* 释放器入场动效 */
.rs-release-stage {
    animation: releaseRise 0.4s ease both;
}
@keyframes releaseRise {
    from {
        opacity: 0;
        transform: translateY(32rpx) scale(0.96);
        filter: blur(4rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0) scale(1);
        filter: blur(0);
    }
}

/* ★ 释放触发器（判词下方圆形发光按钮） */
.rs-release-trigger {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: -200rpx;
    position: relative;
    z-index: 5;
}

/* 闪电画布层 */
.rs-trigger-lightning {
    position: absolute;
    top: -120rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 420rpx;
    height: 420rpx;
    pointer-events: none;
    z-index: 1;
}

/* 按钮主体 */
.rs-trigger-btn {
    position: relative;
    width: 180rpx;
    height: 180rpx;
    border-radius: 50%;
    background: radial-gradient(circle at 45% 40%, #152244 30%, #0d1528 70%);
    box-shadow:
        0 0 24rpx rgba(40, 100, 255, 0.5),
        0 0 48rpx rgba(40, 100, 255, 0.3),
        inset 0 0 20rpx rgba(60, 140, 255, 0.2);
    display: flex;
    justify-content: center;
    align-items: center;
    animation: triggerBreath 2.5s ease-in-out infinite;
}
.rs-release-trigger:active .rs-trigger-btn {
    transform: scale(0.92);
    box-shadow:
        0 0 36rpx rgba(80, 160, 255, 0.7),
        0 0 72rpx rgba(40, 120, 255, 0.5);
}

@keyframes triggerBreath {
    0%,
    100% {
        box-shadow:
            0 0 20rpx rgba(40, 100, 255, 0.4),
            0 0 40rpx rgba(40, 100, 255, 0.2);
    }
    50% {
        box-shadow:
            0 0 40rpx rgba(60, 160, 255, 0.7),
            0 0 80rpx rgba(60, 160, 255, 0.4),
            0 0 120rpx rgba(40, 100, 255, 0.2);
    }
}

/* 旋转光环 */
.rs-trigger-ring {
    position: absolute;
    border-radius: 50%;
    border: 2rpx solid transparent;
    pointer-events: none;
}
.rs-trigger-ring-inner {
    width: 136rpx;
    height: 136rpx;
    border-top: 3rpx solid rgba(0, 220, 255, 0.8);
    border-bottom: 3rpx solid rgba(0, 220, 255, 0.8);
    border-left: 3rpx solid rgba(0, 220, 255, 0.2);
    border-right: 3rpx solid rgba(0, 220, 255, 0.2);
    filter: drop-shadow(0 0 6rpx rgba(0, 220, 255, 0.6));
    animation: ringClockwise 3s linear infinite;
}
.rs-trigger-ring-outer {
    width: 162rpx;
    height: 162rpx;
    border-top: 2rpx solid rgba(60, 100, 255, 0.6);
    border-right: 2rpx solid rgba(60, 100, 255, 0.6);
    border-left: 2rpx solid rgba(60, 100, 255, 0.1);
    border-bottom: 2rpx solid rgba(60, 100, 255, 0.1);
    filter: drop-shadow(0 0 4rpx rgba(60, 100, 255, 0.4));
    animation: ringCounter 4s linear infinite;
}
@keyframes ringClockwise {
    0% {
        transform: rotate(0deg);
    }
    100% {
        transform: rotate(360deg);
    }
}
@keyframes ringCounter {
    0% {
        transform: rotate(360deg);
    }
    100% {
        transform: rotate(0deg);
    }
}

/* 电源图标 ⏻ */
.rs-trigger-icon {
    position: relative;
    width: 64rpx;
    height: 64rpx;
    animation: iconBreath 3s ease-in-out infinite;
}
.rs-trigger-icon::before {
    content: "";
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 6rpx;
    height: 36rpx;
    background: #ffffff;
    border-radius: 3rpx;
    box-shadow: 0 0 8rpx rgba(255, 255, 255, 0.6);
}
.rs-trigger-icon::after {
    content: "";
    position: absolute;
    bottom: 6rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 38rpx;
    height: 18rpx;
    border: 6rpx solid #ffffff;
    border-top: none;
    border-radius: 0 0 22rpx 22rpx;
    filter: drop-shadow(4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3))
        drop-shadow(-4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3));
}
@keyframes iconBreath {
    0%,
    100% {
        opacity: 1;
    }
    50% {
        opacity: 0.65;
    }
}

/* 按钮下方提示文字 */
.rs-trigger-hint {
    margin-top: 8rpx;
    font-size: 22rpx;
    font-weight: 700;
    color: #5599cc;
    letter-spacing: 6rpx;
    text-shadow: 0 0 6rpx rgba(80, 140, 200, 0.4);
}

/* 治愈文本区 */
.rs-healing {
    display: flex;
    flex-direction: column;
    animation: healFadeIn 0.8s ease 0.1s both;
    position: relative;
    margin-bottom: 36rpx;
    width: 100%;
}
@keyframes healFadeIn {
    from {
        opacity: 0;
        transform: translateY(24rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
/* 分享分隔条 */
.rs-share-bar {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 28rpx 0 16rpx;
    user-select: none;
}
.rs-share-bar-text {
    font-size: 20rpx;
    color: #ccc;
    letter-spacing: 4rpx;
    font-weight: 400;
}

/* 底部 */
.rs-footer {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    margin-top: 48rpx;
    padding-bottom: 40rpx;
}
.rs-btn {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 22rpx;
    font-size: 22rpx;
    font-weight: 500;
}
.rs-btn-back {
    background: transparent;
    color: #999;
    border: 2rpx solid #ddd;
    letter-spacing: 1rpx;
}
.rs-btn-back:active {
    opacity: 0.6;
}
.rs-btn-retry {
    background: transparent;
    color: #bbb;
    border: 2rpx solid transparent;
    text-decoration: underline;
    text-underline-offset: 4rpx;
}
.rs-btn-retry:active {
    opacity: 0.5;
}

/* ===== 通用动效 ===== */
.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(16rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
