<template>
    <view class="gq-container">
        <view class="result-area animate-fade">
            <!-- 顶部冷淡标签 -->
            <view class="rs-header">
                <text class="rs-header-left">检测结果</text>
                <text class="rs-header-right">// 仅供参考 · 别太当真</text>
            </view>

            <!-- 分数中央大区（始终显示） -->
            <view class="rs-score-zone" :class="scoreMoodClass">
                <text class="rs-score-num">{{ displayScore }}</text>
                <text class="rs-score-unit">%</text>
                <text class="rs-score-label">{{ scoreLabel }}</text>
            </view>

            <!-- 大师勋章 -->
            <view v-if="isMasterBadgeUnlocked" class="badge-master-chip">
                <text class="badge-master-icon">⚡</text>
                <text class="badge-master-text">内耗大师</text>
            </view>

            <!-- 非 0 分时显示判词 + 释放器 -->
            <template v-if="sceneScore > 0">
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

                <!-- ★ 释放按钮（位于判词下方，中心对齐卡片底部） — 双主题随机 -->
                <view
                    v-if="hasPickedAnyA && clearingPhase === 'idle'"
                    class="rs-release-trigger"
                    :class="['lt-theme', ltThemeClass]"
                    @click="onVerdictTap"
                >
                    <!-- 闪电层 — Vue 数据驱动 -->
                    <view class="lightning-layer">
                        <view
                            v-for="bolt in bolts"
                            :key="bolt.id"
                            class="bolt-group"
                        >
                            <view
                                v-for="(seg, si) in bolt.segments"
                                :key="si"
                                :class="seg.className"
                                :style="segStyle(seg)"
                            />
                        </view>
                    </view>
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
                        @score-update="onScoreUpdate"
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
                        :force-shiny="isCatSpecialUnlocked"
                    />
                    <view class="rs-share-bar">
                        <text class="rs-share-bar-text"
                            >· · · · · · · · · · · · · · ·</text
                        >
                    </view>
                </view>
            </template>

            <!-- 0分：只显示猫咪卡片，隐藏分数/判词/释放 -->
            <template v-else>
                <view class="rs-zero-egg">
                    <view v-if="combo" class="rs-healing rs-healing-zero">
                        <ReleasePoster
                            :message="combo.msg"
                            :confetti-theme="combo.theme.id"
                            :force-shiny="isCatSpecialUnlocked"
                        />
                    </view>
                </view>
            </template>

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
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import ReleasePoster from "@/components/release-poster.vue";
import ReleaseMachine from "@/components/release-machine.vue";

const { trackPageView, trackRelease, trackShare } = useAnalytics();
const { has: hasUnlock } = useUnlocks();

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

// ═══ 0分彩蛋 ═══
const zeroIndex = ref(0);
const zeroLines = [
    { a: "没有选项是你的形状", b: "但你已经赢了——你拒绝被输入" },
    { a: "有些问题本来就没有答案", b: "而你选择不假装有" },
    { a: "你跳过了所有题目", b: "所以呢？世界照转，工资照发" },
    { a: "内耗值 0%", b: "——恭喜你，已成佛" },
    { a: "检测报告说你没病", b: "但如果你觉得有，那就是检测的问题" },
    { a: "今天的内耗检测仪坏了", b: "好消息：你省下了三分钟人生" },
    { a: "你拒绝了被分类", b: "某种程度上这是最高的反抗" },
    { a: "0 分不是因为你不存在", b: "是因为你这套题的格子太小" },
];
const onZeroTap = () => {
    zeroIndex.value = (zeroIndex.value + 1) % zeroLines.length;
};

// ═══ 闪电数据驱动（双主题随机） ═══
interface BoltSeg {
    left: number;
    top: number;
    width: number;
    angle: number;
    className: string;
}
interface LightningBolt {
    id: number;
    segments: BoltSeg[];
}
const bolts = ref<LightningBolt[]>([]);
let boltIdCounter = 0;
const ltThemeClass = ref(hasUnlock("theme-exclusive") && Math.random() > 0.5 ? "theme-a" : "theme-b");
let lightningTimer: ReturnType<typeof setInterval> | null = null;

const segStyle = (seg: BoltSeg) => {
    const base = {
        left: seg.left + "rpx",
        top: seg.top + "rpx",
        width: seg.width + "rpx",
        transform: `rotate(${seg.angle}deg)`,
        transformOrigin: "0 0",
    };
    // 需要在 style 里用 height 区分主线和白芯（白芯更细）
    return base;
};

const startLightning = () => {
    const cx = 210;
    const cy = 210;
    const isThemeA = ltThemeClass.value === "theme-a";

    lightningTimer = setInterval(() => {
        if (Math.random() > 0.16) return;

        const baseAngle = Math.random() * Math.PI * 2;
        const sr = 80 + Math.random() * 16;
        const er = 120 + Math.random() * 70;
        const branches = 1 + Math.floor(Math.random() * 3);
        const jitter = 0.35;

        for (let b = 0; b < branches; b++) {
            const offset = b === 0 ? 0 : (Math.random() - 0.5) * 0.9;
            const lenScale = b === 0 ? 1 : 0.35 + Math.random() * 0.55;
            const segCount = b === 0 ? 4 : 2 + Math.floor(Math.random() * 3);
            const segments: BoltSeg[] = [];

            let px = cx + Math.cos(baseAngle + offset) * sr;
            let py = cy + Math.sin(baseAngle + offset) * sr;

            for (let i = 1; i <= segCount; i++) {
                const t = i / segCount;
                const r = sr + (er - sr) * t * lenScale;
                const a = (baseAngle + offset) + (Math.random() - 0.5) * jitter * (0.5 + t);
                const nx = cx + Math.cos(a) * r;
                const ny = cy + Math.sin(a) * r;

                const dx = nx - px;
                const dy = ny - py;
                const segLen = Math.sqrt(dx * dx + dy * dy);
                const segAngle = Math.atan2(dy, dx) * (180 / Math.PI);

                // 主线条
                segments.push({
                    left: px,
                    top: py,
                    width: segLen,
                    angle: segAngle,
                    className: "lightning-bolt",
                });

                // 白芯（仅蓝光主题）
                if (isThemeA) {
                    segments.push({
                        left: px,
                        top: py,
                        width: segLen,
                        angle: segAngle,
                        className: "lightning-core",
                    });
                }

                px = nx;
                py = ny;
            }

            const id = ++boltIdCounter;
            bolts.value.push({ id, segments });

            // 生命周期结束 → 移除
            const life = 250 + Math.random() * 350;
            setTimeout(() => {
                bolts.value = bolts.value.filter((blt) => blt.id !== id);
            }, life);
        }
    }, 160);
};

const { combo, randomize } = useRelease();

// 读取数据
onLoad(() => {
    const saved = uni.getStorageSync("quizResult");

    // 支持 deep-link: 朋友分享的结果页直接渲染
    if (saved) {
        activeSceneId.value = saved.sceneId || "";
        totalScore.value = saved.totalScore || 0;
        answerHistory.value = saved.answerHistory ?? [];
        uni.removeStorageSync("quizResult");
    }

    // null guard: 没有 saved 数据时, 默认到首页
    if (!saved && !activeSceneId.value) {
        activeSceneId.value = "life";
        totalScore.value = 0;
        answerHistory.value = [];
    }

    clearingPhase.value = "idle";
    randomize();
    const qLen =
        (saved?.questionCount as number) ??
        (sceneList as Scene[]).find((s) => s.id === activeSceneId.value)?.questions?.length ??
        0;
    if (saved?.questionCount) savedQuestionCount.value = saved.questionCount as number;
    if (qLen > 0 && totalScore.value > 0) {
        shareScore.value = Math.round((totalScore.value / (qLen * 30)) * 100);
    }
    trackPageView("result");
});

// ===== 计算属性 =====
const activeScene = computed(() =>
    (sceneList as Scene[]).find((s) => s.id === activeSceneId.value),
);

const questionsLen = computed(() => activeScene.value?.questions?.length ?? 0);
const savedQuestionCount = ref(0);

const sceneScore = computed(() => {
    const len = savedQuestionCount.value || questionsLen.value;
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
    if (lightningTimer !== null) clearInterval(lightningTimer);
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

onShareAppMessage(() => {
    trackShare("result");
    const badge = isMasterBadgeUnlocked.value ? ' ⚡' : '';
    return {
        title: `${shareSceneName.value} · 我的内耗检测结果：${shareScore.value}%${badge}`,
        path: `/pages/home/index?shareResult=1&sceneId=${activeSceneId.value}&score=${shareScore.value}`,
    };
});

onShareTimeline(() => {
    trackShare("result");
    const badge = isMasterBadgeUnlocked.value ? ' ⚡' : '';
    return {
        title: `${shareSceneName.value} · 我的内耗检测结果：${shareScore.value}%${badge}`,
    };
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

/** 签到3天后解锁异色猫咪 */
const isCatSpecialUnlocked = computed(() => hasUnlock("cat-special"));

/** 签到30天后解锁大师勋章 */
const isMasterBadgeUnlocked = computed(() => hasUnlock("badge-master"));

const healingText = computed(() => {
    return (
        activeScene.value?.healing ??
        "去你的完美主义。今天多摸鱼十分钟，是你应得的系统红利。及格就行，真的。"
    );
});

// ===== 释放器回调 =====
const onVerdictTap = () => {
    trackRelease("button");
    clearingPhase.value = "shattering";
    setTimeout(() => {
        clearingPhase.value = "releasing";
    }, 350);
};

const onReleaseStarted = () => {
    startScoreAnimation();
};

const onScoreUpdate = (val: number) => {
    animatedScore.value = val;
};

const onReleaseCleared = () => {
    clearingPhase.value = "healing";
};

onMounted(() => {
    setTimeout(startLightning, 200);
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

/* ===== 闪电层（Vue 数据驱动） ===== */
.lightning-layer {
    position: absolute;
    top: -120rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 420rpx;
    height: 420rpx;
    pointer-events: none;
    z-index: 1;
}

/* === 双主题共用结构 === */
.rs-trigger-btn {
    position: relative;
    width: 180rpx;
    height: 180rpx;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
}
.rs-release-trigger:active .rs-trigger-btn {
    transform: scale(0.92);
}

.rs-trigger-ring {
    position: absolute;
    border-radius: 50%;
    border: 2rpx solid transparent;
    pointer-events: none;
}

.rs-trigger-icon {
    position: relative;
    width: 64rpx;
    height: 64rpx;
}

.rs-trigger-icon::before {
    content: "";
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 6rpx;
    height: 36rpx;
    border-radius: 3rpx;
}

.rs-trigger-icon::after {
    content: "";
    position: absolute;
    bottom: 6rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 38rpx;
    height: 18rpx;
    border-width: 6rpx;
    border-style: solid;
    border-top: none;
    border-radius: 0 0 22rpx 22rpx;
}

.rs-trigger-hint {
    margin-top: 8rpx;
    font-size: 22rpx;
    font-weight: 700;
    letter-spacing: 6rpx;
}

/* 公用旋转 */
@keyframes ringClockwise {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
@keyframes ringCounter {
    0% { transform: rotate(360deg); }
    100% { transform: rotate(0deg); }
}

/* ==========================
   ☯ 主题 A：原版蓝光能量
   ========================== */
.lt-theme.theme-a .rs-trigger-btn {
    background: radial-gradient(circle at 45% 40%, #152244 30%, #0d1528 70%);
    box-shadow:
        0 0 24rpx rgba(40, 100, 255, 0.5),
        0 0 48rpx rgba(40, 100, 255, 0.3),
        inset 0 0 20rpx rgba(60, 140, 255, 0.2);
    animation: a-breath 2.5s ease-in-out infinite;
}
.lt-theme.theme-a:active .rs-trigger-btn {
    box-shadow:
        0 0 36rpx rgba(80, 160, 255, 0.7),
        0 0 72rpx rgba(40, 120, 255, 0.5);
}
@keyframes a-breath {
    0%, 100% {
        box-shadow: 0 0 20rpx rgba(40, 100, 255, 0.4), 0 0 40rpx rgba(40, 100, 255, 0.2);
        transform: scale(1);
    }
    50% {
        box-shadow: 0 0 40rpx rgba(60, 160, 255, 0.7), 0 0 80rpx rgba(60, 160, 255, 0.4), 0 0 120rpx rgba(40, 100, 255, 0.2);
        transform: scale(1.06);
    }
}

.lt-theme.theme-a .rs-trigger-ring-inner {
    width: 136rpx;
    height: 136rpx;
    border-top: 3rpx solid rgba(0, 220, 255, 0.8);
    border-bottom: 3rpx solid rgba(0, 220, 255, 0.8);
    border-left: 3rpx solid rgba(0, 220, 255, 0.2);
    border-right: 3rpx solid rgba(0, 220, 255, 0.2);
    filter: drop-shadow(0 0 6rpx rgba(0, 220, 255, 0.6));
    animation: ringClockwise 3s linear infinite;
}
.lt-theme.theme-a .rs-trigger-ring-outer {
    width: 162rpx;
    height: 162rpx;
    border-top: 2rpx solid rgba(60, 100, 255, 0.6);
    border-right: 2rpx solid rgba(60, 100, 255, 0.6);
    border-left: 2rpx solid rgba(60, 100, 255, 0.1);
    border-bottom: 2rpx solid rgba(60, 100, 255, 0.1);
    filter: drop-shadow(0 0 4rpx rgba(60, 100, 255, 0.4));
    animation: ringCounter 4s linear infinite;
}

.lt-theme.theme-a .rs-trigger-icon {
    animation: a-icon 3s ease-in-out infinite;
}
.lt-theme.theme-a .rs-trigger-icon::before {
    background: #ffffff;
    box-shadow: 0 0 8rpx rgba(255, 255, 255, 0.6);
}
.lt-theme.theme-a .rs-trigger-icon::after {
    border-color: #ffffff;
    filter: drop-shadow(4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3))
            drop-shadow(-4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3));
}
@keyframes a-icon {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.65; }
}

.lt-theme.theme-a .rs-trigger-hint {
    color: #5599cc;
    text-shadow: 0 0 6rpx rgba(80, 140, 200, 0.4);
}

/* 闪电样式 — 蓝光 */
.lt-theme.theme-a .bolt-group {
    filter: drop-shadow(0 0 8rpx #00aaff) drop-shadow(0 0 3rpx #ffffff);
    pointer-events: none;
}
.lt-theme.theme-a .lightning-bolt {
    position: absolute;
    height: 3rpx;
    border-radius: 1.5rpx;
    background: linear-gradient(90deg, #ffffff, #b3f0ff);
    transform-origin: 0 0;
    pointer-events: none;
}
.lt-theme.theme-a .lightning-core {
    position: absolute;
    height: 1rpx;
    border-radius: 0.5rpx;
    background: #ffffff;
    transform-origin: 0 0;
    pointer-events: none;
}

/* ==========================
   ☯ 主题 B：黑白极简
   ========================== */
.lt-theme.theme-b .rs-trigger-btn {
    background: radial-gradient(circle at 40% 35%, #fafafa 0%, #e8e4df 50%, #d5d0ca 100%);
    box-shadow:
        0 2rpx 20rpx rgba(0, 0, 0, 0.06),
        0 0 0 1rpx rgba(0, 0, 0, 0.04),
        inset 0 1rpx 0 rgba(255, 255, 255, 0.8);
    animation: b-breath 3s ease-in-out infinite;
}
.lt-theme.theme-b:active .rs-trigger-btn {
    box-shadow:
        0 4rpx 30rpx rgba(0, 0, 0, 0.12),
        0 0 0 1rpx rgba(0, 0, 0, 0.08);
}
@keyframes b-breath {
    0%, 100% {
        box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.06), 0 0 0 1rpx rgba(0, 0, 0, 0.04);
        transform: scale(1);
    }
    50% {
        box-shadow: 0 4rpx 30rpx rgba(0, 0, 0, 0.12), 0 0 0 1rpx rgba(0, 0, 0, 0.08);
        transform: scale(1.02);
    }
}

.lt-theme.theme-b .rs-trigger-ring-inner {
    width: 136rpx;
    height: 136rpx;
    border-top: 1rpx solid #1a1a1a;
    border-bottom: 1rpx solid #1a1a1a;
    border-left: 1rpx solid rgba(0, 0, 0, 0.15);
    border-right: 1rpx solid rgba(0, 0, 0, 0.15);
    filter: drop-shadow(0 0 4rpx rgba(0, 0, 0, 0.1));
    animation: ringClockwise 4s linear infinite;
}
.lt-theme.theme-b .rs-trigger-ring-outer {
    width: 162rpx;
    height: 162rpx;
    border-top: 1rpx solid #1a1a1a;
    border-right: 1rpx solid #1a1a1a;
    border-left: 1rpx solid rgba(0, 0, 0, 0.05);
    border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
    filter: drop-shadow(0 0 3rpx rgba(0, 0, 0, 0.08));
    animation: ringCounter 5s linear infinite;
}

.lt-theme.theme-b .rs-trigger-icon {
    animation: b-icon 4s ease-in-out infinite;
}
.lt-theme.theme-b .rs-trigger-icon::before {
    background: #1a1a1a;
    box-shadow: 0 0 4rpx rgba(0, 0, 0, 0.15);
}
.lt-theme.theme-b .rs-trigger-icon::after {
    border-color: #1a1a1a;
    filter: drop-shadow(3rpx 3rpx 4rpx rgba(0, 0, 0, 0.15))
            drop-shadow(-3rpx 3rpx 4rpx rgba(0, 0, 0, 0.15));
}
@keyframes b-icon {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.75; }
}

.lt-theme.theme-b .rs-trigger-hint {
    color: #4a4a4a;
    font-weight: 300;
    letter-spacing: 6rpx;
}

/* 闪电样式 — 黑白 */
.lt-theme.theme-b .bolt-group {
    filter: drop-shadow(0 0 4rpx rgba(255,255,255,0.3))
            drop-shadow(0 0 8rpx rgba(255,255,255,0.1));
    pointer-events: none;
}
.lt-theme.theme-b .lightning-bolt {
    position: absolute;
    height: 2rpx;
    border-radius: 0.5rpx;
    background: #cccccc;
    transform-origin: 0 0;
    pointer-events: none;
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
.rs-healing-zero {
    margin-top: 40rpx;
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

/* 0分彩蛋卡片 */
.rs-zero-egg {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 48rpx;
}
.rs-zero-card {
    padding: 48rpx 40rpx;
    background: #faf9f5;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;
}
.rs-zero-line1 {
    font-size: 34rpx;
    font-weight: 700;
    color: #1a1a1a;
    text-align: center;
    line-height: 1.6;
}
.rs-zero-line2 {
    font-size: 24rpx;
    font-weight: 500;
    color: #777;
    text-align: center;
    line-height: 1.7;
}
.rs-zero-prompt {
    margin-top: 20rpx;
    font-size: 20rpx;
    color: #bbb;
    letter-spacing: 2rpx;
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

/* ===== 大师勋章 ===== */
.badge-master-chip {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    padding: 16rpx 32rpx;
    margin-bottom: 24rpx;
    border: 2rpx solid #cc4b37;
    background: rgba(204, 75, 55, 0.06);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
.badge-master-icon {
    font-size: 32rpx;
}
.badge-master-text {
    font-size: 24rpx;
    font-weight: 900;
    color: #cc4b37;
    letter-spacing: 4rpx;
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
