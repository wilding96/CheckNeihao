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

            <!-- 防火墙交互区 -->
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
                    <text class="fw-label">内耗释放器 · 长按清空 ↓</text>
                    <view class="fw-track">
                        <view
                            class="fw-track-bar"
                            :class="'fw-bar-s' + firewallStage"
                        ></view>
                    </view>
                    <text class="fw-prompt">{{ fwStageText }}</text>
                </view>
            </view>

            <!-- 治愈文本区 -->
            <view
                v-if="clearingPhase === 'healing'"
                class="rs-healing"
                @touchstart.stop.prevent
                @touchmove.stop.prevent
                @touchend.stop.prevent
            >
                <view class="rs-healing-emojis">
                    <text class="emoji e-1">🎉</text>
                    <text class="emoji e-2">🎊</text>
                    <text class="emoji e-3">✨</text>
                    <text class="emoji e-4">💥</text>
                    <text class="emoji e-5">🎈</text>
                    <text class="emoji e-6">🌟</text>
                    <text class="emoji e-7">🎆</text>
                    <text class="emoji e-8">🦄</text>
                    <text class="emoji e-9">🔥</text>
                    <text class="emoji e-10">💫</text>
                    <text class="emoji e-11">🍀</text>
                    <text class="emoji e-12">🌻</text>
                    <text class="emoji e-13">🕊️</text>
                    <text class="emoji e-14">🎶</text>
                    <text class="emoji e-15">🍃</text>
                    <text class="emoji e-16">⭐</text>
                    <text class="emoji e-17">💖</text>
                    <text class="emoji e-18">🌈</text>
                </view>
                <text class="rs-healing-text">{{ healingText }}</text>
                <view class="rs-healing-divider"></view>
                <text class="rs-healing-hint"
                    >长按保存平静 · 截图分享给同样需要喘口气的朋友</text
                >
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
const firewallBonus = ref(0);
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
    firewallBonus.value = 0;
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
    if (firewallDone.value)
        return Math.min(sceneScore.value + firewallBonus.value, 100);
    return sceneScore.value;
});

const scoreMoodClass = computed(() => {
    const s = sceneScore.value;
    if (s <= 33) return "score-faded";
    if (s <= 66) return "score-neon";
    return "score-fever";
});

const scoreLabel = computed(() => {
    const s = sceneScore.value;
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
        return "🔥 按住释放 · 一键清空内耗存量";
    if (firewallStage.value === 1) return "[   ] 扫描高能耗进程中…";
    if (firewallStage.value === 2) return "[>  ] 定位过度负责模块…";
    return "[>>] 即将强制终止 — 保持按压 即将释放!";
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
        firewallBonus.value = 15 + Math.floor(Math.random() * 11);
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

/* 防火墙 */
.fw-zone {
    margin-bottom: 28rpx;
}
.fw-card {
    background: linear-gradient(135deg, #ffffff 0%, #fdf5f3 50%, #fff 100%);
    border: 2rpx solid #cc4b37;
    padding: 32rpx 36rpx 28rpx;
    position: relative;
    overflow: hidden;
    box-shadow: 4rpx 4rpx 0 #cc4b37, 0 0 0 0 rgba(204, 75, 55, 0);
    animation: fwIdleGlow 2.4s ease-in-out infinite;
}
@keyframes fwIdleGlow {
    0%, 100% { box-shadow: 4rpx 4rpx 0 #cc4b37, 0 0 0 0 rgba(204, 75, 55, 0); }
    50% { box-shadow: 4rpx 4rpx 0 #cc4b37, 0 0 28rpx 8rpx rgba(204, 75, 55, 0.18); }
}
.fw-label {
    font-size: 26rpx;
    font-weight: 900;
    color: #cc4b37;
    letter-spacing: 6rpx;
    display: block;
    margin-bottom: 16rpx;
    text-align: center;
}
.fw-track {
    height: 22rpx;
    background: #f0e8e6;
    margin-bottom: 16rpx;
    border: 1rpx solid #d4c8c4;
}
.fw-track-bar {
    height: 100%;
    width: 100%;
    background: linear-gradient(90deg, #ff6b5b, #cc4b37);
    transition: transform 0.25s ease;
}
.fw-stage-1 { border-color: #cc4b37; }
.fw-stage-1 .fw-track-bar {
    animation: fwShrink1 0.7s ease forwards;
}
@keyframes fwShrink1 {
    from { transform: scaleX(1); }
    to { transform: scaleX(0.7); }
}
.fw-stage-2 { border-color: #cc4b37; }
.fw-stage-2 .fw-track-bar {
    animation: fwShrink2 0.35s ease forwards;
    transform: scaleX(0.7);
}
@keyframes fwShrink2 {
    from { transform: scaleX(0.7); }
    to { transform: scaleX(0.45); }
}
.fw-stage-3 {
    border-color: #a83122;
    animation: fwPulse 0.5s ease infinite alternate;
}
@keyframes fwPulse {
    from { opacity: 1; }
    to { opacity: 0.75; }
}
.fw-stage-3 .fw-track-bar {
    background: #a83122;
    transform: scaleX(0.3);
}
.fw-prompt {
    font-size: 22rpx;
    color: #999;
    text-align: center;
    display: block;
    font-family: "Courier New", "Menlo", "Consolas", monospace;
    letter-spacing: 1rpx;
    transition: color 0.2s;
}
.fw-stage-1 .fw-prompt { color: #aa6b5b; }
.fw-stage-2 .fw-prompt { color: #cc4b37; }
.fw-stage-3 .fw-prompt {
    color: #a83122;
    animation: promptBlink 0.4s ease infinite alternate;
}
@keyframes promptBlink {
    from { opacity: 1; }
    to { opacity: 0.35; }
}

/* 治愈文本区 */
.rs-healing {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60rpx 40rpx 60rpx;
    animation: healFadeIn 0.8s ease 0.1s both;
    position: relative;
    overflow: visible;
}
@keyframes healFadeIn {
    from { opacity: 0; transform: translateY(24rpx); }
    to { opacity: 1; transform: translateY(0); }
}

/* emoji 爆裂 */
.rs-healing-emojis {
    position: absolute;
    top: 30rpx;
    left: 50%;
    width: 0;
    height: 0;
    pointer-events: none;
    z-index: 2;
}
.emoji {
    position: absolute;
    opacity: 0;
}
.e-1 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0s; font-size: 72rpx; left: -10rpx; --dx: 0rpx; --dy: -260rpx; }
.e-2 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0.04s; font-size: 60rpx; left: -50rpx; --dx: -80rpx; --dy: -210rpx; }
.e-3 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0.08s; font-size: 68rpx; left: 40rpx; --dx: 80rpx; --dy: -230rpx; }
.e-4 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0.03s; font-size: 80rpx; left: 80rpx; --dx: 160rpx; --dy: -150rpx; }
.e-5 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0.07s; font-size: 56rpx; left: 120rpx; --dx: 220rpx; --dy: -60rpx; }
.e-6 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0.05s; font-size: 64rpx; left: -80rpx; --dx: -180rpx; --dy: -170rpx; }
.e-7 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0.1s; font-size: 58rpx; left: -120rpx; --dx: -210rpx; --dy: -80rpx; }
.e-8 { animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards; animation-delay: 0.02s; font-size: 76rpx; left: -30rpx; --dx: -50rpx; --dy: -280rpx; }
.e-9 { animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards; animation-delay: 0.25s; font-size: 52rpx; left: 60rpx; --dx: 150rpx; --dy: -30rpx; }
.e-10 { animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards; animation-delay: 0.28s; font-size: 48rpx; left: -70rpx; --dx: -160rpx; --dy: 40rpx; }
.e-11 { animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards; animation-delay: 0.22s; font-size: 56rpx; left: 10rpx; --dx: 30rpx; --dy: 220rpx; }
.e-12 { animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards; animation-delay: 0.32s; font-size: 50rpx; left: 130rpx; --dx: 200rpx; --dy: 60rpx; }
.e-13 { animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards; animation-delay: 0.26s; font-size: 54rpx; left: -130rpx; --dx: -220rpx; --dy: 0rpx; }
.e-14 { animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards; animation-delay: 0.52s; font-size: 44rpx; left: 30rpx; --dx: 110rpx; --dy: 200rpx; }
.e-15 { animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards; animation-delay: 0.58s; font-size: 40rpx; left: -40rpx; --dx: -120rpx; --dy: 170rpx; }
.e-16 { animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards; animation-delay: 0.5s; font-size: 48rpx; left: 100rpx; --dx: 150rpx; --dy: 150rpx; }
.e-17 { animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards; animation-delay: 0.62s; font-size: 38rpx; left: -100rpx; --dx: -150rpx; --dy: 130rpx; }
.e-18 { animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards; animation-delay: 0.65s; font-size: 42rpx; left: 0rpx; --dx: 0rpx; --dy: -200rpx; }

@keyframes emojiBlast1 {
    0% { opacity: 0; transform: translate(0, 0) scale(0) rotate(0deg); }
    12% { opacity: 1; transform: translate(0, 0) scale(2.5) rotate(20deg); }
    28% { opacity: 1; transform: translate(0, 0) scale(1.6) rotate(80deg); }
    45% { opacity: 1; transform: translate(calc(var(--dx) * 0.35), calc(var(--dy) * 0.35)) scale(1.8) rotate(220deg); }
    70% { opacity: 0.8; transform: translate(calc(var(--dx) * 0.75), calc(var(--dy) * 0.75)) scale(1.1) rotate(400deg); }
    90% { opacity: 0.35; transform: translate(calc(var(--dx) * 0.95), calc(var(--dy) * 0.95)) scale(0.5) rotate(520deg); }
    100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.15) rotate(580deg); }
}
@keyframes emojiBlast2 {
    0% { opacity: 0; transform: translate(0, 0) scale(0.1) rotate(-30deg); }
    18% { opacity: 1; transform: translate(calc(var(--dx) * 0.15), calc(var(--dy) * 0.15)) scale(2) rotate(60deg); }
    45% { opacity: 1; transform: translate(calc(var(--dx) * 0.55), calc(var(--dy) * 0.55)) scale(1.5) rotate(260deg); }
    75% { opacity: 0.6; transform: translate(calc(var(--dx) * 0.85), calc(var(--dy) * 0.85)) scale(0.7) rotate(420deg); }
    100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.1) rotate(520deg); }
}
@keyframes emojiBlast3 {
    0% { opacity: 0; transform: translate(0, 20rpx) scale(0); }
    10% { opacity: 1; transform: translate(calc(var(--dx) * 0.05), calc(var(--dy) * 0.05)) scale(1.5); }
    30% { opacity: 0.95; transform: translate(calc(var(--dx) * 0.3), calc(var(--dy) * 0.3)) scale(1.2) rotate(50deg); }
    55% { opacity: 0.7; transform: translate(calc(var(--dx) * 0.6), calc(var(--dy) * 0.6)) scale(0.9) rotate(140deg); }
    80% { opacity: 0.35; transform: translate(calc(var(--dx) * 0.85), calc(var(--dy) * 0.85)) scale(0.5) rotate(200deg); }
    100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.1) rotate(260deg); }
}

.rs-healing-text {
    font-size: 32rpx;
    font-weight: 700;
    color: #1a1a1a;
    line-height: 2;
    text-align: center;
    white-space: pre-line;
}
.rs-healing-divider {
    width: 48rpx;
    height: 2rpx;
    background: #1a1a1a;
    margin: 48rpx 0 28rpx;
    opacity: 0.12;
}
.rs-healing-hint {
    font-size: 20rpx;
    color: #bbb;
    font-weight: 500;
    text-align: center;
    letter-spacing: 1rpx;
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
